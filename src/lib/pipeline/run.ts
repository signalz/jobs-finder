import { and, desc, eq, isNull } from "drizzle-orm";
import type { db as Db } from "@/lib/db/client";
import { fetchRuns } from "@/lib/db/schema";
import { readProfile } from "@/lib/profile/repo";
import type { ProfileInput } from "@/lib/profile/schema";
import { sources as allSources } from "@/lib/sources";
import type { JobSource, RawJob, SearchQuery } from "@/lib/sources/types";
import { ingest, prepareJobs } from "./ingest";

export type SourceReport =
  | {
      source: string;
      name: string;
      status: "ok";
      found: number;
      kept: number;
      inserted: number;
      ms: number;
    }
  | { source: string; name: string; status: "skipped"; reason: string }
  | { source: string; name: string; status: "error"; error: string };

export function buildQuery(profile: ProfileInput): SearchQuery {
  const core = profile.skills
    .filter((s) => s.weight === 3)
    .map((s) => s.name)
    .slice(0, 5);
  return {
    keywords: [...profile.roles.slice(0, 3), ...core],
    locations: profile.locations,
    includeRemote: profile.includeRemote,
  };
}

async function lastSuccess(
  db: typeof Db,
  source: string,
): Promise<Date | null> {
  const [row] = await db
    .select({ startedAt: fetchRuns.startedAt })
    .from(fetchRuns)
    .where(and(eq(fetchRuns.source, source), isNull(fetchRuns.error)))
    .orderBy(desc(fetchRuns.startedAt))
    .limit(1);
  return row?.startedAt ?? null;
}

export interface RunOptions {
  /** Ignore each source's minimum interval. */
  force?: boolean;
  /** Only these source ids. */
  only?: string[];
  sources?: JobSource[];
  now?: Date;
}

/**
 * Fetch every enabled source, then filter, score and store the results.
 * Network calls run in parallel; database writes run one source at a time.
 */
export async function runFetch(
  db: typeof Db,
  opts: RunOptions = {},
): Promise<SourceReport[]> {
  const profile = await readProfile(db);
  if (!profile)
    throw new Error(
      "No profile yet. Set one up at /profile or run `npm run profile:seed`.",
    );
  const query = buildQuery(profile);
  const now = opts.now ?? new Date();

  const selected = (opts.sources ?? allSources).filter(
    (s) => s.kind !== "scraper" && (!opts.only || opts.only.includes(s.id)),
  );

  const plans = await Promise.all(
    selected.map(async (s) => {
      if (!s.isConfigured()) return { s, skip: "not configured" };
      if (!opts.force) {
        const last = await lastSuccess(db, s.id);
        const next = last ? last.getTime() + s.minIntervalMinutes * 60_000 : 0;
        if (next > now.getTime()) {
          const mins = Math.ceil((next - now.getTime()) / 60_000);
          return {
            s,
            skip: `fetched recently; next fetch allowed in ${mins} min`,
          };
        }
      }
      return { s, skip: null };
    }),
  );

  const fetched = await Promise.all(
    plans.map(async ({ s, skip }) => {
      if (skip) return { s, skip };
      const started = Date.now();
      try {
        const raws: RawJob[] = await s.fetch(query);
        return { s, raws, ms: Date.now() - started };
      } catch (error) {
        return {
          s,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    }),
  );

  const reports: SourceReport[] = [];
  for (const f of fetched) {
    const base = { source: f.s.id, name: f.s.name };
    if ("skip" in f && f.skip) {
      reports.push({ ...base, status: "skipped", reason: f.skip });
      continue;
    }
    if ("error" in f && f.error) {
      await db.insert(fetchRuns).values({
        source: f.s.id,
        startedAt: now,
        finishedAt: new Date(),
        error: f.error,
      });
      reports.push({ ...base, status: "error", error: f.error });
      continue;
    }
    if ("raws" in f && f.raws) {
      try {
        const prepared = prepareJobs(f.raws, profile);
        const { kept, inserted } = await ingest(db, prepared, now);
        await db.insert(fetchRuns).values({
          source: f.s.id,
          startedAt: now,
          finishedAt: new Date(),
          found: f.raws.length,
          kept,
          inserted,
        });
        reports.push({
          ...base,
          status: "ok",
          found: f.raws.length,
          kept,
          inserted,
          ms: f.ms,
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await db.insert(fetchRuns).values({
          source: f.s.id,
          startedAt: now,
          finishedAt: new Date(),
          error: message,
        });
        reports.push({ ...base, status: "error", error: message });
      }
    }
  }
  return reports;
}
