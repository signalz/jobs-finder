"use client";

import { useActionState, useState } from "react";
import type { ProfileInput, Skill } from "@/lib/profile/schema";
import { saveProfileAction, type SaveProfileState } from "./actions";

const weightLabels: Record<number, string> = {
  3: "Core",
  2: "Solid",
  1: "Familiar",
};

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900";
const labelClass = "text-sm font-medium";
const hintClass = "text-xs text-zinc-500";

/** Comma- or newline-separated text → list. */
const splitList = (text: string) =>
  text
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean);

export function ProfileForm({ initial }: { initial: ProfileInput }) {
  const [skills, setSkills] = useState<Skill[]>(initial.skills);
  const [newSkill, setNewSkill] = useState("");
  const [newWeight, setNewWeight] = useState(2);
  const [roles, setRoles] = useState(initial.roles.join(", "));
  const [locations, setLocations] = useState(initial.locations.join(", "));
  const [includeRemote, setIncludeRemote] = useState(initial.includeRemote);
  const [years, setYears] = useState(initial.yearsExperience?.toString() ?? "");
  const [minSalary, setMinSalary] = useState(
    initial.minSalaryUsd?.toString() ?? "",
  );
  const [resume, setResume] = useState(initial.resumeText ?? "");

  const [state, formAction, pending] = useActionState<
    SaveProfileState,
    FormData
  >(saveProfileAction, { status: "idle" });

  const payload: ProfileInput = {
    skills,
    roles: splitList(roles),
    locations: splitList(locations),
    includeRemote,
    yearsExperience: years === "" ? null : Number(years),
    minSalaryUsd: minSalary === "" ? null : Number(minSalary),
    resumeText: resume.trim() === "" ? null : resume,
  };

  function addSkill() {
    const name = newSkill.trim();
    if (!name) return;
    setSkills((prev) => {
      const i = prev.findIndex(
        (s) => s.name.toLowerCase() === name.toLowerCase(),
      );
      if (i === -1) return [...prev, { name, weight: newWeight }];
      return prev.map((s, j) => (j === i ? { ...s, weight: newWeight } : s));
    });
    setNewSkill("");
  }

  const setWeight = (name: string, weight: number) =>
    setSkills((prev) =>
      prev.map((s) => (s.name === name ? { ...s, weight } : s)),
    );
  const removeSkill = (name: string) =>
    setSkills((prev) => prev.filter((s) => s.name !== name));

  return (
    <form action={formAction} className="flex flex-col gap-8">
      <input type="hidden" name="payload" value={JSON.stringify(payload)} />

      <section className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-semibold">Skills</h2>
          <p className={hintClass}>
            Weight tells the matcher what matters most. Core skills count three
            times as much as familiar ones.
          </p>
        </div>

        {[3, 2, 1].map((w) => {
          const group = skills.filter((s) => s.weight === w);
          if (group.length === 0) return null;
          return (
            <div key={w} className="flex flex-col gap-1.5">
              <span className="text-xs font-medium tracking-wide text-zinc-500 uppercase">
                {weightLabels[w]} ({group.length})
              </span>
              <ul className="flex flex-wrap gap-1.5">
                {group.map((s) => (
                  <li
                    key={s.name}
                    className="flex items-center gap-1 rounded-full border border-zinc-300 py-0.5 pr-1 pl-3 text-sm dark:border-zinc-700"
                  >
                    {s.name}
                    <select
                      aria-label={`Weight for ${s.name}`}
                      value={s.weight}
                      onChange={(e) =>
                        setWeight(s.name, Number(e.target.value))
                      }
                      className="rounded bg-transparent text-xs text-zinc-500"
                    >
                      {[3, 2, 1].map((v) => (
                        <option key={v} value={v}>
                          {weightLabels[v]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => removeSkill(s.name)}
                      aria-label={`Remove ${s.name}`}
                      className="rounded-full px-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}

        <div className="flex gap-2">
          <input
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addSkill();
              }
            }}
            placeholder="Add a skill, e.g. GraphQL"
            className={inputClass}
          />
          <select
            aria-label="Weight for new skill"
            value={newWeight}
            onChange={(e) => setNewWeight(Number(e.target.value))}
            className={`${inputClass} w-32`}
          >
            {[3, 2, 1].map((v) => (
              <option key={v} value={v}>
                {weightLabels[v]}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={addSkill}
            className="rounded-md border border-zinc-300 px-3 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            Add
          </button>
        </div>
      </section>

      <section className="grid gap-5 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 sm:col-span-2">
          <span className={labelClass}>Target roles</span>
          <input
            value={roles}
            onChange={(e) => setRoles(e.target.value)}
            className={inputClass}
          />
          <span className={hintClass}>
            Comma-separated. Used to build search queries.
          </span>
        </label>
        <label className="flex flex-col gap-1.5 sm:col-span-2">
          <span className={labelClass}>Locations</span>
          <input
            value={locations}
            onChange={(e) => setLocations(e.target.value)}
            className={inputClass}
          />
          <span className={hintClass}>
            Comma-separated, e.g. Vietnam, Hanoi.
          </span>
        </label>
        <label className="flex items-center gap-2 sm:col-span-2">
          <input
            type="checkbox"
            checked={includeRemote}
            onChange={(e) => setIncludeRemote(e.target.checked)}
          />
          <span className="text-sm">
            Also include remote jobs open worldwide
          </span>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={labelClass}>Years of experience</span>
          <input
            type="number"
            min={0}
            max={60}
            value={years}
            onChange={(e) => setYears(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={labelClass}>Minimum salary (USD / year)</span>
          <input
            type="number"
            min={0}
            step={1000}
            value={minSalary}
            onChange={(e) => setMinSalary(e.target.value)}
            placeholder="Optional"
            className={inputClass}
          />
          <span className={hintClass}>
            Jobs that list a lower salary rank lower.
          </span>
        </label>
      </section>

      <label className="flex flex-col gap-1.5">
        <span className={labelClass}>Resume</span>
        <textarea
          value={resume}
          onChange={(e) => setResume(e.target.value)}
          rows={10}
          placeholder="Paste your resume. It's used for match scoring and stays in your local database."
          className={`${inputClass} font-mono text-xs`}
        />
      </label>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          {pending ? "Saving…" : "Save profile"}
        </button>
        <p aria-live="polite" className="text-sm">
          {state.status === "saved" && (
            <span className="text-green-700 dark:text-green-400">Saved.</span>
          )}
          {state.status === "error" && (
            <span className="text-red-700 dark:text-red-400">
              {state.errors.join(" ")}
            </span>
          )}
        </p>
      </div>
    </form>
  );
}
