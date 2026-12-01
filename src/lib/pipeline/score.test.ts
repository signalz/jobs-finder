import { describe, expect, it } from "vitest";
import { scoreJob, skillPattern } from "./score";

describe("skillPattern", () => {
  it("matches punctuation variants", () => {
    const re = skillPattern("Next.js");
    expect(re.test("We use NextJS")).toBe(true);
    expect(re.test("next js app router")).toBe(true);
    expect(re.test("Next.js 15")).toBe(true);
  });

  it("respects word edges", () => {
    expect(skillPattern("Java").test("JavaScript only")).toBe(false);
    expect(skillPattern("Java").test("Java and Kotlin")).toBe(true);
    expect(skillPattern("Nx").test("nginx")).toBe(false);
  });

  it("handles symbols in names", () => {
    expect(skillPattern("CI/CD").test("own the ci/cd pipeline")).toBe(true);
    expect(skillPattern("C++").test("modern c++ code")).toBe(true);
  });
});

const profile = {
  skills: [
    { name: "React", weight: 3 },
    { name: "TypeScript", weight: 3 },
    { name: "Next.js", weight: 3 },
    { name: "Kubernetes", weight: 1 },
  ],
  yearsExperience: 13,
  minSalaryUsd: null,
};

describe("scoreJob", () => {
  it("ranks a matching senior frontend role highly", () => {
    const r = scoreJob(
      {
        title: "Senior React Engineer",
        description: "TypeScript, Next.js and a bit of Kubernetes",
      },
      profile,
    );
    expect(r.matched).toEqual(["React", "TypeScript", "Next.js", "Kubernetes"]);
    expect(r.score).toBeGreaterThanOrEqual(85);
  });

  it("scores an unrelated backend role low", () => {
    const r = scoreJob(
      { title: "Backend Engineer", description: "Go, Postgres, Kafka" },
      profile,
    );
    expect(r.matched).toEqual([]);
    expect(r.score).toBeLessThan(15);
  });

  it("penalises junior titles for experienced profiles", () => {
    const senior = scoreJob(
      { title: "Frontend Engineer", description: "React" },
      profile,
    ).score;
    const junior = scoreJob(
      { title: "Junior Frontend Engineer", description: "React" },
      profile,
    ).score;
    expect(junior).toBeLessThan(senior);
  });

  it("penalises USD salaries below the minimum", () => {
    const job = {
      title: "Frontend Engineer",
      description: "React",
      salaryMax: 40_000,
      salaryCurrency: "USD",
    };
    const without = scoreJob(job, profile).score;
    const withMin = scoreJob(job, { ...profile, minSalaryUsd: 60_000 }).score;
    expect(withMin).toBe(without - 15);
  });

  it("stays within 0–100", () => {
    const r = scoreJob({ title: "Junior intern", description: "" }, profile);
    expect(r.score).toBe(0);
  });
});
