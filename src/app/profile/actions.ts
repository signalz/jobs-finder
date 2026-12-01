"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { rescoreAll } from "@/lib/pipeline/ingest";
import { profileInputSchema, saveProfile } from "@/lib/profile";

export type SaveProfileState =
  | { status: "idle" }
  | { status: "saved"; at: number }
  | { status: "error"; errors: string[] };

export async function saveProfileAction(
  _prev: SaveProfileState,
  formData: FormData,
): Promise<SaveProfileState> {
  let json: unknown;
  try {
    json = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return {
      status: "error",
      errors: ["The form data could not be read. Reload and try again."],
    };
  }

  const result = profileInputSchema.safeParse(json);
  if (!result.success) {
    return {
      status: "error",
      errors: result.error.issues.map((i) => i.message),
    };
  }

  await saveProfile(result.data);
  // Scores depend on skills and salary, so stored jobs are re-scored.
  // Location filters apply at fetch time; jobs already stored stay until hidden.
  await rescoreAll(db, result.data);
  refresh();
  return { status: "saved", at: Date.now() };
}
