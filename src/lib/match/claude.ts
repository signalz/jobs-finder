import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import {
  buildJobMessage,
  matchSchema,
  type JobForPrompt,
  type MatchResult,
} from "./prompt";
import type { TokenUsage } from "./pricing";

export const DEFAULT_MODEL = "claude-opus-5-5";

export function matchModel(): string {
  return process.env.JOBS_FINDER_MODEL?.trim() || DEFAULT_MODEL;
}

/** Models that accept the server-side refusal fallback ("default" routing). */
const supportsDefaultFallback = new Set([
  "claude-opus-5-5",
  "claude-sonnet-5-5",
  "claude-fable-5-2",
  "claude-fable-5-1",
  "claude-opus-5",
]);

export class MatchError extends Error {}

export interface ScoredJob {
  result: MatchResult;
  usage: TokenUsage;
  /** The model that actually answered (differs when a fallback ran). */
  servedBy: string;
}

/**
 * Score one job. The system prompt (rubric + profile + resume) is identical for every
 * job in a run and marked for caching, so only the first call pays full price for it.
 */
export async function scoreJobWithClaude(
  client: Anthropic,
  model: string,
  systemPrompt: string,
  job: JobForPrompt,
): Promise<ScoredJob> {
  const response = await client.beta.messages.parse({
    model,
    max_tokens: 4000,
    system: [
      {
        type: "text",
        text: systemPrompt,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [{ role: "user", content: buildJobMessage(job) }],
    // Scoring is classification-like work, so low effort keeps cost and latency down.
    output_config: { effort: "low", format: betaZodOutputFormat(matchSchema) },
    ...(supportsDefaultFallback.has(model)
      ? {
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default" as const,
        }
      : {}),
  });

  const usage: TokenUsage = {
    input: response.usage.input_tokens ?? 0,
    output: response.usage.output_tokens ?? 0,
    cacheWrite: response.usage.cache_creation_input_tokens ?? 0,
    cacheRead: response.usage.cache_read_input_tokens ?? 0,
  };

  if (response.stop_reason === "refusal") {
    const category = response.stop_details?.category ?? "unspecified";
    throw new MatchError(`Claude declined to score this job (${category})`);
  }
  if (response.stop_reason === "max_tokens") {
    throw new MatchError("Response was cut off before it finished");
  }
  const parsed = response.parsed_output;
  if (!parsed)
    throw new MatchError("Response didn't match the expected format");

  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
  return {
    result: {
      ...parsed,
      score: clamp(
        parsed.eligibility === "restricted"
          ? Math.min(parsed.score, 30)
          : parsed.score,
      ),
      matched: parsed.matched.slice(0, 6),
      missing: parsed.missing.slice(0, 6),
    },
    usage,
    servedBy: response.model,
  };
}
