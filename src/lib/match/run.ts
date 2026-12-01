import Anthropic from "@anthropic-ai/sdk";
import { and, desc, eq, inArray, isNull, ne, or } from "drizzle-orm";
import type { db as Db } from "@/lib/db/client";
import { jobs } from "@/lib/db/schema";
import { readProfile } from "@/lib/profile/repo";
import { mapLimit } from "@/lib/sources/http";
import {
  MatchError,
  matchModel,
  scoreJobWithClaude,
  type ScoredJob,
} from "./claude";
import { emptyUsage, estimateCostUsd, type TokenUsage } from "./pricing";
import { buildSystemPrompt, profileHash, type JobForPrompt } from "./prompt";

export interface MatchRunResult {
  model: string;
  candidates: number;
  scored: number;
  failed: { jobId: number; title: string; error: string }[];
  usage: TokenUsage;
  estimatedCostUsd: number | null;
}

export interface MatchOptions {
  /** How many of the best keyword-scored jobs to send. */
  limit?: number;
  concurrency?: number;
  model?: string;
  /** Injected for tests; defaults to the real API call. */
  scoreOne?: (systemPrompt: string, job: JobForPrompt) => Promise<ScoredJob>;
  now?: Date;
}

/**
 * Score the top `limit` jobs (by keyword score) that are new or saved and have no
 * Claude score for the current profile yet.
 */
export async function runMatch(
  db: typeof Db,
  opts: MatchOptions = {},
): Promise<MatchRunResult> {
  const profile = await readProfile(db);
  if (!profile)
    throw new Error("No profile yet. Set one up at /profile first.");
  const model = opts.model ?? matchModel();
  const limit = opts.limit ?? 30;
  const hash = profileHash(profile);
  const systemPrompt = buildSystemPrompt(profile);

  let scoreOne = opts.scoreOne;
  if (!scoreOne) {
    const client = new Anthropic();
    scoreOne = (system, job) => scoreJobWithClaude(client, model, system, job);
  }

  const candidates = await db
    .select()
    .from(jobs)
    .where(
      and(
        inArray(jobs.status, ["new", "saved"]),
        or(
          isNull(jobs.llmProfileHash),
          ne(jobs.llmProfileHash, hash),
          ne(jobs.llmModel, model),
        ),
      ),
    )
    .orderBy(desc(jobs.keywordScore))
    .limit(limit);

  const usage = emptyUsage();
  const failed: MatchRunResult["failed"] = [];
  let scored = 0;

  // Score the first job alone so the cached prefix exists before the rest run in parallel.
  const [first, ...rest] = candidates;
  const handle = async (job: (typeof candidates)[number]) => {
    try {
      const out = await scoreOne(systemPrompt, job);
      for (const k of Object.keys(usage) as (keyof TokenUsage)[])
        usage[k] += out.usage[k];
      const { score, ...reasons } = out.result;
      await db
        .update(jobs)
        .set({
          llmScore: score,
          llmReasons: reasons,
          llmModel: model,
          llmScoredAt: opts.now ?? new Date(),
          llmProfileHash: hash,
          llmError: null,
        })
        .where(eq(jobs.id, job.id));
      scored++;
    } catch (error) {
      // A bad key fails every job the same way, so stop the run.
      if (
        error instanceof Anthropic.AuthenticationError ||
        error instanceof Anthropic.PermissionDeniedError
      ) {
        throw new Error(
          "Anthropic API key missing or invalid. Set ANTHROPIC_API_KEY in .env.local.",
        );
      }
      // Per-job problems (refusal, bad output, rate limit after retries) are recorded and skipped.
      if (error instanceof MatchError || error instanceof Anthropic.APIError) {
        const message = error.message;
        failed.push({ jobId: job.id, title: job.title, error: message });
        await db
          .update(jobs)
          .set({ llmError: message })
          .where(eq(jobs.id, job.id));
        return;
      }
      // Anything else (e.g. no credentials configured) would fail every job: stop the run.
      const message = error instanceof Error ? error.message : String(error);
      const hint =
        !process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN
          ? " Add ANTHROPIC_API_KEY to .env.local."
          : "";
      throw new Error(`Couldn't call Claude: ${message}.${hint}`, {
        cause: error,
      });
    }
  };

  if (first) await handle(first);
  if (rest.length) {
    const { errors } = await mapLimit(rest, opts.concurrency ?? 4, handle);
    if (errors.length) throw errors[0].error;
  }

  return {
    model,
    candidates: candidates.length,
    scored,
    failed,
    usage,
    estimatedCostUsd: estimateCostUsd(model, usage),
  };
}
