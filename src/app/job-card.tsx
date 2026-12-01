import type { JobStatus } from "@/lib/db/schema";
import type { JobWithListings } from "@/lib/jobs";
import { sourceById } from "@/lib/sources";
import { setJobStatusAction } from "./actions";

function ago(date: Date | null): string | null {
  if (!date) return null;
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return months < 12 ? `${months}mo ago` : `${Math.floor(months / 12)}y ago`;
}

function salary(job: JobWithListings): string | null {
  if (job.salaryMin || job.salaryMax) {
    const fmt = (n: number) => `${Math.round(n / 1000)}k`;
    const range =
      job.salaryMin && job.salaryMax
        ? `${fmt(job.salaryMin)}–${fmt(job.salaryMax)}`
        : fmt((job.salaryMin ?? job.salaryMax)!);
    return `${job.salaryCurrency ?? ""} ${range}`.trim();
  }
  return job.salaryText;
}

function scoreClass(score: number) {
  if (score >= 60)
    return "bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200";
  if (score >= 35)
    return "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200";
  return "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300";
}

const actionsFor: Record<JobStatus, { status: JobStatus; label: string }[]> = {
  new: [
    { status: "saved", label: "Save" },
    { status: "applied", label: "Applied" },
    { status: "hidden", label: "Hide" },
  ],
  saved: [
    { status: "applied", label: "Applied" },
    { status: "new", label: "Unsave" },
    { status: "hidden", label: "Hide" },
  ],
  applied: [{ status: "saved", label: "Move to saved" }],
  hidden: [{ status: "new", label: "Unhide" }],
};

export function JobCard({ job }: { job: JobWithListings }) {
  const keyword = Math.round(job.keywordScore ?? 0);
  const ai = job.llmScore !== null ? Math.round(job.llmScore) : null;
  const score = ai ?? keyword;
  const reasons = ai !== null ? job.llmReasons : null;
  const primary = job.listings[0]?.url;
  const pay = salary(job);
  const posted = ago(job.postedAt);

  return (
    <li className="flex flex-col gap-2 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <a
            href={primary}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium hover:underline"
          >
            {job.title}
          </a>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {job.company}
            {job.location && (
              <>
                {" "}
                ·{" "}
                {job.location.length > 80
                  ? `${job.location.slice(0, 80)}…`
                  : job.location}
              </>
            )}
          </p>
        </div>
        <span className="flex shrink-0 flex-col items-end gap-0.5">
          <span
            title={
              ai !== null
                ? `Claude's match score (${job.llmModel})`
                : "Keyword match score"
            }
            className={`rounded-md px-2 py-0.5 text-sm font-semibold tabular-nums ${scoreClass(score)}`}
          >
            {ai !== null && (
              <span className="mr-1 text-[10px] font-medium opacity-70">
                AI
              </span>
            )}
            {score}
          </span>
          {ai !== null && (
            <span className="text-[10px] text-zinc-500 tabular-nums">
              keywords {keyword}
            </span>
          )}
        </span>
      </div>

      {reasons && (
        <div className="flex flex-col gap-1.5 text-sm">
          <p className="text-zinc-700 dark:text-zinc-300">{reasons.summary}</p>
          {reasons.eligibility !== "eligible" && (
            <p
              className={`text-xs ${
                reasons.eligibility === "restricted"
                  ? "text-red-700 dark:text-red-400"
                  : "text-amber-700 dark:text-amber-400"
              }`}
            >
              {reasons.eligibility === "restricted"
                ? "May not be open to you: "
                : "Location unclear: "}
              {reasons.eligibilityNote}
            </p>
          )}
          {reasons.missing.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-zinc-500">Gaps:</span>
              {reasons.missing.map((m) => (
                <span
                  key={m}
                  className="rounded-full border border-red-200 px-2 py-0.5 text-red-800 dark:border-red-900 dark:text-red-300"
                >
                  {m}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
      {job.llmError && ai === null && (
        <p className="text-xs text-amber-700 dark:text-amber-400">
          Claude couldn&apos;t score this job: {job.llmError}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="rounded-full border border-zinc-300 px-2 py-0.5 dark:border-zinc-700">
          {job.locationFit === "local" ? "Vietnam" : "Remote"}
        </span>
        {pay && (
          <span className="rounded-full border border-zinc-300 px-2 py-0.5 dark:border-zinc-700">
            {pay}
          </span>
        )}
        {(reasons?.matched ?? job.matchedSkills).slice(0, 8).map((s) => (
          <span
            key={s}
            className="rounded-full bg-zinc-100 px-2 py-0.5 dark:bg-zinc-800"
          >
            {s}
          </span>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
        <span>
          {posted && <>Posted {posted} · </>}
          via{" "}
          {job.listings.map((l, i) => {
            const src = sourceById.get(l.source);
            return (
              <span key={`${l.source}-${l.url}`}>
                {i > 0 && ", "}
                <a
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  {src?.name ?? l.source}
                </a>
              </span>
            );
          })}
        </span>
        <span className="flex gap-1">
          {actionsFor[job.status].map((a) => (
            <form
              key={a.status}
              action={setJobStatusAction.bind(null, job.id, a.status)}
            >
              <button
                type="submit"
                className="rounded-md border border-zinc-300 px-2 py-1 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                {a.label}
              </button>
            </form>
          ))}
        </span>
      </div>
    </li>
  );
}
