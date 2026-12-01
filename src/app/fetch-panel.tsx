"use client";

import { useActionState } from "react";
import { fetchJobsAction, type FetchState } from "./actions";

export function FetchPanel() {
  const [state, action, pending] = useActionState<FetchState, FormData>(
    fetchJobsAction,
    {
      status: "idle",
    },
  );

  return (
    <div className="flex flex-col gap-2">
      <form action={action} className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          {pending ? "Fetching…" : "Fetch new jobs"}
        </button>
        <label className="flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-400">
          <input type="checkbox" name="force" />
          Ignore rate limits
        </label>
      </form>
      {state.status === "error" && (
        <p className="text-sm text-red-700 dark:text-red-400">{state.error}</p>
      )}
      {state.status === "done" && (
        <ul className="grid gap-x-6 gap-y-0.5 text-xs text-zinc-600 sm:grid-cols-2 dark:text-zinc-400">
          {state.reports.map((r) => (
            <li key={r.source}>
              <span className="font-medium text-zinc-800 dark:text-zinc-200">
                {r.name}
              </span>{" "}
              {r.status === "ok" &&
                `· ${r.found} found, ${r.kept} kept, ${r.inserted} new`}
              {r.status === "skipped" && `· skipped (${r.reason})`}
              {r.status === "error" && (
                <span className="text-red-700 dark:text-red-400">
                  · {r.error}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
