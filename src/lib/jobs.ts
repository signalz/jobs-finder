import "server-only";
import {
  and,
  count,
  desc,
  eq,
  gte,
  inArray,
  like,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { db } from "@/lib/db";
import { jobStatuses, jobs, listings, type JobStatus } from "@/lib/db/schema";

export interface JobFilters {
  status: JobStatus;
  fit: "all" | "local" | "remote";
  minScore: number;
  source: string | null;
  q: string;
}

/** Claude's score when the job has one, otherwise the keyword score. */
const effectiveScore = sql<number>`coalesce(${jobs.llmScore}, ${jobs.keywordScore})`;

const asOne = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;

export function parseFilters(
  params: Record<string, string | string[] | undefined>,
): JobFilters {
  const status = asOne(params.status);
  const fit = asOne(params.fit);
  const min = Number(asOne(params.min));
  return {
    status: jobStatuses.includes(status as JobStatus)
      ? (status as JobStatus)
      : "new",
    fit: fit === "local" || fit === "remote" ? fit : "all",
    minScore: Number.isFinite(min) && min > 0 ? Math.min(min, 100) : 0,
    source: asOne(params.source)?.trim() || null,
    q: asOne(params.q)?.trim().slice(0, 100) ?? "",
  };
}

function where(f: Omit<JobFilters, "status">): SQL[] {
  const conds: SQL[] = [];
  if (f.fit === "local") conds.push(eq(jobs.locationFit, "local"));
  if (f.fit === "remote") conds.push(eq(jobs.locationFit, "remote-anywhere"));
  if (f.minScore > 0) conds.push(gte(effectiveScore, f.minScore));
  if (f.source) {
    conds.push(
      inArray(
        jobs.id,
        db
          .select({ id: listings.jobId })
          .from(listings)
          .where(eq(listings.source, f.source)),
      ),
    );
  }
  if (f.q) {
    const pattern = `%${f.q.replace(/[%_\\]/g, "\\$&")}%`;
    conds.push(
      or(
        like(jobs.title, pattern),
        like(jobs.company, pattern),
        like(jobs.location, pattern),
      )!,
    );
  }
  return conds;
}

export async function listJobs(f: JobFilters, limit = 200) {
  const rows = await db
    .select()
    .from(jobs)
    .where(and(eq(jobs.status, f.status), ...where(f)))
    .orderBy(desc(effectiveScore), desc(jobs.keywordScore), desc(jobs.postedAt))
    .limit(limit);

  const ids = rows.map((r) => r.id);
  const links = ids.length
    ? await db
        .select({
          jobId: listings.jobId,
          source: listings.source,
          url: listings.url,
        })
        .from(listings)
        .where(inArray(listings.jobId, ids))
    : [];
  const byJob = new Map<number, { source: string; url: string }[]>();
  for (const l of links) byJob.set(l.jobId, [...(byJob.get(l.jobId) ?? []), l]);

  return rows.map((r) => ({ ...r, listings: byJob.get(r.id) ?? [] }));
}

export type JobWithListings = Awaited<ReturnType<typeof listJobs>>[number];

/** Number of jobs per status under the current non-status filters, for the tabs. */
export async function statusCounts(
  f: JobFilters,
): Promise<Record<JobStatus, number>> {
  const rows = await db
    .select({ status: jobs.status, n: count() })
    .from(jobs)
    .where(and(...where(f)))
    .groupBy(jobs.status);
  const out = Object.fromEntries(jobStatuses.map((s) => [s, 0])) as Record<
    JobStatus,
    number
  >;
  for (const r of rows) out[r.status] = r.n;
  return out;
}

export async function setJobStatus(id: number, status: JobStatus) {
  await db.update(jobs).set({ status }).where(eq(jobs.id, id));
}

/** Sources that have at least one stored listing, for the filter dropdown. */
export async function sourcesWithJobs(): Promise<string[]> {
  const rows = await db
    .selectDistinct({ source: listings.source })
    .from(listings)
    .orderBy(listings.source);
  return rows.map((r) => r.source);
}
