import "server-only";
import { db } from "@/lib/db";
import { emptyProfile, readProfile, writeProfile } from "./repo";
import type { ProfileInput } from "./schema";

export async function getProfile(): Promise<{
  profile: ProfileInput;
  exists: boolean;
}> {
  const stored = await readProfile(db);
  return stored
    ? { profile: stored, exists: true }
    : { profile: emptyProfile, exists: false };
}

export async function saveProfile(input: ProfileInput): Promise<void> {
  await writeProfile(db, input);
}

export { profileInputSchema, type ProfileInput, type Skill } from "./schema";
