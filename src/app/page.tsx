import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { jobStatuses, type JobStatus } from "@/lib/db/schema";
import {
  listJobs,
  parseFilters,
  sourcesWithJobs,
  statusCounts,
  type JobFilters,
} from "@/lib/jobs";
import { getProfile } from "@/lib/profile";
import { sourceById, sources } from "@/lib/sources";
import { FetchPanel } from "./fetch-panel";
import { MatchPanel } from "./match-panel";
import { JobCard } from "./job-card";

const statusLabels: Record<JobStatus, string> = {
  new: "New",
  saved: "Saved",
  applied: "Applied",
  hidden: "Hidden",
};

const inputClass =
  "rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900";

function hrefWith(f: JobFilters, patch: Partial<JobFilters>) {
  const next = { ...f, ...patch };
  const p = new URLSearchParams();
  if (next.status !== "new") p.set("status", next.status);
  if (next.fit !== "all") p.set("fit", next.fit);
  if (next.minScore) p.set("min", String(next.minScore));
  if (next.source) p.set("source", next.source);
  if (next.q) p.set("q", next.q);
  const s = p.toString();
  return s ? `/?${s}` : "/";
}

async function Jobs({
  searchParams,
}: {
  searchParams: PageProps<"/">["searchParams"];
}) {
  // Job data and "posted 3d ago" are per request.
  await connection();
  const f = parseFilters(await searchParams);
  const [{ exists }, list, counts, usedSources] = await Promise.all([
    getProfile(),
    listJobs(f),
    statusCounts(f),
    sourcesWithJobs(),
  ]);

  if (!exists) {
    return (
      <p className="text-sm">
        <Link href="/profile" className="underline">
          Set up your profile
        </Link>{" "}
        first. Jobs are filtered and ranked against it.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <form className="flex flex-wrap items-end gap-2" action="/">
        {f.status !== "new" && (
          <input type="hidden" name="status" value={f.status} />
        )}
        <input
          name="q"
          defaultValue={f.q}
          placeholder="Search title, company, location"
          className={`${inputClass} min-w-48 flex-1`}
        />
        <select
          name="fit"
          defaultValue={f.fit}
          aria-label="Location"
          className={inputClass}
        >
          <option value="all">Vietnam + remote</option>
          <option value="local">Vietnam only</option>
          <option value="remote">Remote only</option>
        </select>
        <select
          name="min"
          defaultValue={String(f.minScore)}
          aria-label="Minimum score"
          className={inputClass}
        >
          <option value="0">Any score</option>
          <option value="35">Score 35+</option>
          <option value="50">Score 50+</option>
          <option value="60">Score 60+</option>
        </select>
        <select
          name="source"
          defaultValue={f.source ?? ""}
          aria-label="Source"
          className={inputClass}
        >
          <option value="">All sources</option>
          {usedSources.map((s) => (
            <option key={s} value={s}>
              {sourceById.get(s)?.name ?? s}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className={`${inputClass} hover:bg-zinc-100 dark:hover:bg-zinc-800`}
        >
          Filter
        </button>
      </form>

      <nav className="flex gap-1 border-b border-zinc-200 text-sm dark:border-zinc-800">
        {jobStatuses.map((s) => (
          <Link
            key={s}
            href={hrefWith(f, { status: s })}
            className={`-mb-px border-b-2 px-3 py-2 ${
              s === f.status
                ? "border-zinc-900 font-medium dark:border-zinc-100"
                : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            }`}
          >
            {statusLabels[s]}{" "}
            <span className="text-zinc-400 tabular-nums">{counts[s]}</span>
          </Link>
        ))}
      </nav>

      {list.length === 0 ? (
        <p className="py-8 text-center text-sm text-zinc-500">
          No jobs here. Try other filters, or fetch new jobs.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {list.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-10">
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Jobs</h1>
        <FetchPanel />
        <MatchPanel />
      </div>
      <Suspense
        fallback={<p className="text-sm text-zinc-500">Loading jobs…</p>}
      >
        <Jobs searchParams={searchParams} />
      </Suspense>
      <footer className="mt-auto pt-6 text-xs text-zinc-500">
        Jobs from{" "}
        {sources.map((s, i) => (
          <span key={s.id}>
            {i > 0 && ", "}
            <a
              href={s.homepage}
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              {s.name}
            </a>
          </span>
        ))}
        .
      </footer>
    </main>
  );
}
