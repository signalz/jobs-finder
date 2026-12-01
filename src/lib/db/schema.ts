import { sql } from "drizzle-orm";
import {
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const jobStatuses = ["new", "saved", "applied", "hidden"] as const;
export type JobStatus = (typeof jobStatuses)[number];

/** One row per distinct job, after de-duplication across sources. */
export const jobs = sqliteTable(
  "jobs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    /** Hash of normalized company + title + location; merges the same job from several sources. */
    dedupeKey: text("dedupe_key").notNull(),
    title: text("title").notNull(),
    company: text("company").notNull(),
    location: text("location"),
    remote: integer("remote", { mode: "boolean" }).notNull().default(false),
    description: text("description"),
    tags: text("tags", { mode: "json" })
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'`),
    /** "local" (in one of the profile's places) or "remote-anywhere". */
    locationFit: text("location_fit", { enum: ["local", "remote-anywhere"] }),
    /** Salary as the source wrote it, when it isn't given as numbers. */
    salaryText: text("salary_text"),
    salaryMin: integer("salary_min"),
    salaryMax: integer("salary_max"),
    salaryCurrency: text("salary_currency"),
    postedAt: integer("posted_at", { mode: "timestamp" }),
    keywordScore: real("keyword_score"),
    matchedSkills: text("matched_skills", { mode: "json" })
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'`),
    llmScore: real("llm_score"),
    llmReasons: text("llm_reasons", { mode: "json" }).$type<{
      summary: string;
      matched: string[];
      missing: string[];
    }>(),
    status: text("status", { enum: jobStatuses }).notNull().default("new"),
    firstSeenAt: integer("first_seen_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    lastSeenAt: integer("last_seen_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    uniqueIndex("jobs_dedupe_key_idx").on(t.dedupeKey),
    index("jobs_status_idx").on(t.status),
    index("jobs_keyword_score_idx").on(t.keywordScore),
  ],
);

/** Where a job was found. One job can have several listings (e.g. JSearch + Greenhouse). */
export const listings = sqliteTable(
  "listings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    jobId: integer("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    source: text("source").notNull(),
    externalId: text("external_id").notNull(),
    url: text("url").notNull(),
    raw: text("raw", { mode: "json" }),
    fetchedAt: integer("fetched_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    uniqueIndex("listings_source_external_idx").on(t.source, t.externalId),
  ],
);

/** Single-row table holding the user's skills and preferences. */
export const profile = sqliteTable("profile", {
  id: integer("id").primaryKey(),
  /** e.g. [{ name: "react", weight: 3 }] — weight 1–3 */
  skills: text("skills", { mode: "json" })
    .$type<{ name: string; weight: number }[]>()
    .notNull()
    .default(sql`'[]'`),
  roles: text("roles", { mode: "json" })
    .$type<string[]>()
    .notNull()
    .default(sql`'[]'`),
  yearsExperience: integer("years_experience"),
  /** Locations to search, e.g. ["Vietnam", "Ho Chi Minh City"]. */
  locations: text("locations", { mode: "json" })
    .$type<string[]>()
    .notNull()
    .default(sql`'["Vietnam"]'`),
  includeRemote: integer("include_remote", { mode: "boolean" })
    .notNull()
    .default(true),
  minSalaryUsd: integer("min_salary_usd"),
  resumeText: text("resume_text"),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

/** One row per fetch of one source, for the status page and debugging. */
export const fetchRuns = sqliteTable("fetch_runs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  source: text("source").notNull(),
  startedAt: integer("started_at", { mode: "timestamp" }).notNull(),
  finishedAt: integer("finished_at", { mode: "timestamp" }),
  found: integer("found").notNull().default(0),
  /** Jobs that passed the title and location filters. */
  kept: integer("kept").notNull().default(0),
  inserted: integer("inserted").notNull().default(0),
  error: text("error"),
});

export type FetchRun = typeof fetchRuns.$inferSelect;

export type Job = typeof jobs.$inferSelect;
export type Profile = typeof profile.$inferSelect;
