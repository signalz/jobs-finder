"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { jobStatuses, type JobStatus } from "@/lib/db/schema";
import { setJobStatus } from "@/lib/jobs";
import { runMatch, type MatchRunResult } from "@/lib/match/run";
import { runFetch, type SourceReport } from "@/lib/pipeline/run";

export async function setJobStatusAction(id: number, status: JobStatus) {
  if (!Number.isInteger(id) || !jobStatuses.includes(status)) return;
  await setJobStatus(id, status);
  refresh();
}

export type FetchState =
  | { status: "idle" }
  | { status: "done"; reports: SourceReport[] }
  | { status: "error"; error: string };

export async function fetchJobsAction(
  _prev: FetchState,
  formData: FormData,
): Promise<FetchState> {
  try {
    const reports = await runFetch(db, {
      force: formData.get("force") === "on",
    });
    refresh();
    return { status: "done", reports };
  } catch (error) {
    return {
      status: "error",
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

export type MatchState =
  | { status: "idle" }
  | { status: "done"; result: MatchRunResult }
  | { status: "error"; error: string };

export async function matchJobsAction(
  _prev: MatchState,
  formData: FormData,
): Promise<MatchState> {
  const requested = Number(formData.get("limit") ?? 30);
  const limit =
    Number.isInteger(requested) && requested > 0
      ? Math.min(requested, 100)
      : 30;
  try {
    const result = await runMatch(db, { limit });
    refresh();
    return { status: "done", result };
  } catch (error) {
    return {
      status: "error",
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
