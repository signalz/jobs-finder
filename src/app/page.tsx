import { Suspense } from "react";
import { connection } from "next/server";
import { count } from "drizzle-orm";
import { db, schema } from "@/lib/db";

async function DbStatus() {
  await connection();
  const [{ value: jobCount }] = await db
    .select({ value: count() })
    .from(schema.jobs);
  return (
    <p className="text-sm text-zinc-600 dark:text-zinc-400">
      Database connected · {jobCount} job{jobCount === 1 ? "" : "s"} stored
    </p>
  );
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Jobs Finder</h1>
      <p className="text-zinc-700 dark:text-zinc-300">
        Collects job postings from many sources and ranks them against your
        skills. Sources and matching arrive in the next phases.
      </p>
      <Suspense
        fallback={<p className="text-sm text-zinc-500">Checking database…</p>}
      >
        <DbStatus />
      </Suspense>
    </main>
  );
}
