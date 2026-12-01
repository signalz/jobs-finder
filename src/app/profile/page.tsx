import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { getProfile } from "@/lib/profile";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Profile · Jobs Finder" };

async function LoadedForm() {
  await connection();
  const { profile, exists } = await getProfile();
  return (
    <>
      {!exists && (
        <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
          No profile yet. Fill this in, or load one from a file with{" "}
          <code>npm run profile:seed</code>.
        </p>
      )}
      <ProfileForm initial={profile} />
    </>
  );
}

export default function ProfilePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Your profile</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Jobs are searched and ranked against this. It&apos;s stored only in
          your local database.
        </p>
      </div>
      <Suspense
        fallback={<p className="text-sm text-zinc-500">Loading profile…</p>}
      >
        <LoadedForm />
      </Suspense>
    </main>
  );
}
