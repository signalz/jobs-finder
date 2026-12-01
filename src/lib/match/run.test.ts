import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@libsql/client";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as schema from "@/lib/db/schema";
import { writeProfile } from "@/lib/profile/repo";
import { MatchError } from "./claude";
import { profileHash } from "./prompt";
import { runMatch } from "./run";

const profile = {
  skills: [{ name: "React", weight: 3 }],
  roles: ["Frontend Lead"],
  yearsExperience: 13,
  locations: ["Vietnam"],
  includeRemote: true,
  minSalaryUsd: null,
  resumeText: "Resume",
};

const result = {
  score: 80,
  summary: "Good fit.",
  matched: ["React"],
  missing: [],
  eligibility: "eligible" as const,
  eligibilityNote: "Worldwide",
};
const usage = { input: 100, output: 50, cacheWrite: 0, cacheRead: 1000 };

let dir: string;
let db: ReturnType<typeof drizzle<typeof schema>>;

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), "jobs-finder-test-"));
  db = drizzle(createClient({ url: `file:${join(dir, "test.db")}` }), {
    schema,
  });
  await migrate(db, { migrationsFolder: "drizzle" });
  await writeProfile(db, profile);
  const base = { title: "Frontend Engineer", company: "Acme", remote: true };
  await db.insert(schema.jobs).values([
    { ...base, dedupeKey: "a", keywordScore: 90 },
    { ...base, dedupeKey: "b", keywordScore: 70, status: "saved" },
    { ...base, dedupeKey: "c", keywordScore: 95, status: "hidden" },
    {
      ...base,
      dedupeKey: "d",
      keywordScore: 99,
      llmScore: 50,
      llmModel: "claude-opus-5-5",
      llmProfileHash: profileHash(profile),
    },
    { ...base, dedupeKey: "e", keywordScore: 10 },
  ]);
});

afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("runMatch", () => {
  it("scores new and saved jobs without a current score, best keyword score first", async () => {
    const scoreOne = vi
      .fn()
      .mockResolvedValue({ result, usage, servedBy: "claude-opus-5-5" });
    const out = await runMatch(db, {
      limit: 2,
      model: "claude-opus-5-5",
      scoreOne,
    });

    expect(scoreOne.mock.calls.map((c) => c[1].dedupeKey)).toEqual(["a", "b"]);
    expect(out).toMatchObject({ candidates: 2, scored: 2, failed: [] });
    expect(out.usage).toEqual({
      input: 200,
      output: 100,
      cacheWrite: 0,
      cacheRead: 2000,
    });
    expect(out.estimatedCostUsd).toBeCloseTo(
      (200 * 4 + 100 * 20 + 2000 * 0.2) / 1e6,
    );

    const a = await db.query.jobs.findFirst({
      where: eq(schema.jobs.dedupeKey, "a"),
    });
    expect(a).toMatchObject({
      llmScore: 80,
      llmModel: "claude-opus-5-5",
      llmError: null,
    });
    expect(a?.llmReasons).toEqual({
      summary: "Good fit.",
      matched: ["React"],
      missing: [],
      eligibility: "eligible",
      eligibilityNote: "Worldwide",
    });
  });

  it("re-scores jobs when the model changes", async () => {
    const scoreOne = vi
      .fn()
      .mockResolvedValue({ result, usage, servedBy: "claude-sonnet-5-5" });
    await runMatch(db, { limit: 1, model: "claude-sonnet-5-5", scoreOne });
    expect(scoreOne.mock.calls[0][1].dedupeKey).toBe("d");
  });

  it("records per-job failures and continues", async () => {
    const scoreOne = vi
      .fn()
      .mockRejectedValueOnce(
        new MatchError("Claude declined to score this job (cyber)"),
      )
      .mockResolvedValue({ result, usage, servedBy: "claude-opus-5-5" });
    const out = await runMatch(db, {
      limit: 3,
      model: "claude-opus-5-5",
      scoreOne,
    });
    expect(out.scored).toBe(2);
    expect(out.failed).toEqual([
      {
        jobId: expect.any(Number),
        title: "Frontend Engineer",
        error: "Claude declined to score this job (cyber)",
      },
    ]);
    const a = await db.query.jobs.findFirst({
      where: eq(schema.jobs.dedupeKey, "a"),
    });
    expect(a?.llmError).toContain("declined");
  });

  it("stops on errors that aren't about one job, such as missing credentials", async () => {
    const scoreOne = vi
      .fn()
      .mockRejectedValue(new Error("Could not resolve authentication method"));
    await expect(
      runMatch(db, { limit: 3, model: "claude-opus-5-5", scoreOne }),
    ).rejects.toThrow(
      "Couldn't call Claude: Could not resolve authentication method",
    );
    expect(scoreOne).toHaveBeenCalledTimes(1);
    const a = await db.query.jobs.findFirst({
      where: eq(schema.jobs.dedupeKey, "a"),
    });
    expect(a?.llmError).toBeNull();
  });

  it("stops on an authentication error", async () => {
    const auth = new Anthropic.AuthenticationError(
      401,
      undefined,
      "invalid x-api-key",
      new Headers(),
    );
    const scoreOne = vi.fn().mockRejectedValue(auth);
    await expect(
      runMatch(db, { limit: 3, model: "claude-opus-5-5", scoreOne }),
    ).rejects.toThrow("API key missing or invalid");
    expect(scoreOne).toHaveBeenCalledTimes(1);
  });
});
