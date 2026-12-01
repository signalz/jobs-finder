import { eq, inArray } from "drizzle-orm";
import type { db as Db } from "@/lib/db/client";
import { jobs, listings } from "@/lib/db/schema";
import type { ProfileInput } from "@/lib/profile/schema";
import type { RawJob } from "@/lib/sources/types";
import { locationFit, type LocationFit } from "./location";
import { isRelevantTitle } from "./relevance";
import { scoreJob } from "./score";
import { dedupeKey } from "./text";

export interface PreparedJob {
  raw: RawJob;
  key: string;
  fit: LocationFit;
  score: number;
  matched: string[];
}

/**
 * Filter and score raw jobs without touching the database.
 * There is no age cutoff: every feed lists only open jobs, and company boards
 * report when a job was first published, which can be months before it closes.
 */
export function prepareJobs(
  raws: RawJob[],
  profile: ProfileInput,
): PreparedJob[] {
  const out: PreparedJob[] = [];
  for (const raw of raws) {
    if (!raw.title || !raw.company || !raw.url) continue;
    if (!isRelevantTitle(raw.title)) continue;
    const fit = locationFit(raw, profile);
    if (!fit) continue;
    const { score, matched } = scoreJob(raw, profile);
    out.push({
      raw,
      key: dedupeKey(raw.company, raw.title),
      fit,
      score,
      matched,
    });
  }
  return out;
}

export interface IngestResult {
  kept: number;
  inserted: number;
}

/** Upsert prepared jobs and their listings. Job status (saved/applied/hidden) is never overwritten. */
export async function ingest(
  db: typeof Db,
  prepared: PreparedJob[],
  now = new Date(),
): Promise<IngestResult> {
  if (prepared.length === 0) return { kept: 0, inserted: 0 };

  const keys = [...new Set(prepared.map((p) => p.key))];
  const existing = new Set<string>();
  for (let i = 0; i < keys.length; i += 500) {
    const rows = await db
      .select({ key: jobs.dedupeKey })
      .from(jobs)
      .where(inArray(jobs.dedupeKey, keys.slice(i, i + 500)));
    rows.forEach((r) => existing.add(r.key));
  }
  const newKeys = new Set(keys.filter((k) => !existing.has(k)));

  await db.transaction(async (tx) => {
    for (const { raw, key, fit, score, matched } of prepared) {
      const fields = {
        title: raw.title,
        company: raw.company,
        location: raw.location ?? null,
        remote: raw.remote ?? false,
        locationFit: fit,
        description: raw.description ?? null,
        tags: raw.tags ?? [],
        salaryText: raw.salaryText ?? null,
        salaryMin: raw.salaryMin ?? null,
        salaryMax: raw.salaryMax ?? null,
        salaryCurrency: raw.salaryCurrency ?? null,
        postedAt: raw.postedAt ?? null,
        keywordScore: score,
        matchedSkills: matched,
        lastSeenAt: now,
      };
      const [row] = await tx
        .insert(jobs)
        .values({ dedupeKey: key, ...fields, firstSeenAt: now })
        .onConflictDoUpdate({ target: jobs.dedupeKey, set: fields })
        .returning({ id: jobs.id });

      await tx
        .insert(listings)
        .values({
          jobId: row.id,
          source: raw.source,
          externalId: raw.externalId,
          url: raw.url,
          fetchedAt: now,
        })
        .onConflictDoUpdate({
          target: [listings.source, listings.externalId],
          set: { jobId: row.id, url: raw.url, fetchedAt: now },
        });
    }
  });

  return { kept: prepared.length, inserted: newKeys.size };
}

/** Recompute keyword scores for every stored job, e.g. after the profile changes. */
export async function rescoreAll(
  db: typeof Db,
  profile: ProfileInput,
): Promise<number> {
  const rows = await db
    .select({
      id: jobs.id,
      title: jobs.title,
      description: jobs.description,
      tags: jobs.tags,
      salaryMax: jobs.salaryMax,
      salaryCurrency: jobs.salaryCurrency,
    })
    .from(jobs);
  await db.transaction(async (tx) => {
    for (const r of rows) {
      const { score, matched } = scoreJob(r, profile);
      await tx
        .update(jobs)
        .set({ keywordScore: score, matchedSkills: matched })
        .where(eq(jobs.id, r.id));
    }
  });
  return rows.length;
}
