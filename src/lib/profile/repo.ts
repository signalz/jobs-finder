// Profile persistence, shared by the app (through ./index.ts) and CLI scripts.
import { eq } from "drizzle-orm";
import type { db as Db } from "@/lib/db/client";
import { profile } from "@/lib/db/schema";
import type { ProfileInput } from "./schema";

/** The app keeps a single profile row. */
export const PROFILE_ID = 1;

export const emptyProfile: ProfileInput = {
  skills: [],
  roles: [],
  yearsExperience: null,
  locations: ["Vietnam"],
  includeRemote: true,
  minSalaryUsd: null,
  resumeText: null,
};

export async function readProfile(db: typeof Db): Promise<ProfileInput | null> {
  const row = await db.query.profile.findFirst({
    where: eq(profile.id, PROFILE_ID),
  });
  if (!row) return null;
  return {
    skills: row.skills,
    roles: row.roles,
    yearsExperience: row.yearsExperience,
    locations: row.locations,
    includeRemote: row.includeRemote,
    minSalaryUsd: row.minSalaryUsd,
    resumeText: row.resumeText,
  };
}

export async function writeProfile(
  db: typeof Db,
  input: ProfileInput,
): Promise<void> {
  const values = { ...input, updatedAt: new Date() };
  await db
    .insert(profile)
    .values({ id: PROFILE_ID, ...values })
    .onConflictDoUpdate({ target: profile.id, set: values });
}
