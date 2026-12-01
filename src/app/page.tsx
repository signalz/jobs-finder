import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { count } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getProfile } from "@/lib/profile";

async function Status() {
  await connection();
  const [[{ value: jobCount }], { profile, exists }] = await Promise.all([
    db.select({ value: count() }).from(schema.jobs),
    getProfile(),
  ]);
  const core = profile.skills.filter((s) => s.weight === 3).map((s) => s.name);

  return (
    <div className="flex flex-col gap-3 text-sm">
      {exists ? (
        <p className="text-zinc-700 dark:text-zinc-300">
          Profile: {profile.skills.length} skills ({core.slice(0, 5).join(", ")}
          {core.length > 5 ? "…" : ""}), searching{" "}
          {profile.locations.join(", ")}
          {profile.includeRemote ? " + remote" : ""}.{" "}
          <Link href="/profile" className="underline">
            Edit
          </Link>
        </p>
      ) : (
        <p>
          <Link href="/profile" className="underline">
            Set up your profile
          </Link>{" "}
          to start matching jobs.
        </p>
      )}
      <p className="text-zinc-600 dark:text-zinc-400">
        {jobCount} job{jobCount === 1 ? "" : "s"} stored
      </p>
    </div>
  );
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Jobs Finder</h1>
      <p className="text-zinc-700 dark:text-zinc-300">
        Collects job postings from many sources and ranks them against your
        skills. Job sources arrive in the next phase.
      </p>
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading…</p>}>
        <Status />
      </Suspense>
    </main>
  );
}
