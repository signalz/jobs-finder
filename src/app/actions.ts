"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { jobStatuses, type JobStatus } from "@/lib/db/schema";
import { setJobStatus } from "@/lib/jobs";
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
