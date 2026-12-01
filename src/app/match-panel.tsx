"use client";

import { useActionState } from "react";
import { matchJobsAction, type MatchState } from "./actions";

export function MatchPanel() {
  const [state, action, pending] = useActionState<MatchState, FormData>(
    matchJobsAction,
    {
      status: "idle",
    },
  );

  return (
    <div className="flex flex-col gap-2">
      <form action={action} className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          {pending ? "Scoring…" : "Score with Claude"}
        </button>
        <label className="flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-400">
          top
          <select
            name="limit"
            defaultValue="30"
            className="rounded border border-zinc-300 bg-white px-1 py-0.5 dark:border-zinc-700 dark:bg-zinc-900"
          >
            {[10, 30, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          unscored jobs
        </label>
      </form>
      {state.status === "error" && (
        <p className="text-sm text-red-700 dark:text-red-400">{state.error}</p>
      )}
      {state.status === "done" && (
        <p className="text-xs text-zinc-600 dark:text-zinc-400">
          {state.result.candidates === 0
            ? "Every new and saved job already has a Claude score for your current profile."
            : `Scored ${state.result.scored} of ${state.result.candidates} jobs with ${state.result.model}` +
              (state.result.failed.length
                ? ` (${state.result.failed.length} failed)`
                : "") +
              (state.result.estimatedCostUsd !== null
                ? `, about $${state.result.estimatedCostUsd.toFixed(3)}.`
                : ".")}
        </p>
      )}
    </div>
  );
}
