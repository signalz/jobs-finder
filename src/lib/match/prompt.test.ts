import { describe, expect, it } from "vitest";
import {
  buildJobMessage,
  buildSystemPrompt,
  MAX_DESCRIPTION_CHARS,
  profileHash,
} from "./prompt";

const profile = {
  skills: [
    { name: "React", weight: 3 },
    { name: "Kubernetes", weight: 1 },
  ],
  roles: ["Frontend Lead"],
  yearsExperience: 13,
  locations: ["Vietnam"],
  includeRemote: true,
  minSalaryUsd: 60000,
  resumeText: "Led web and mobile teams.",
};

const job = {
  title: "Senior Frontend Engineer",
  company: "Acme",
  location: "Worldwide",
  remote: true,
  salaryText: null,
  salaryMin: null,
  salaryMax: null,
  salaryCurrency: null,
  tags: ["react"],
  description: "Build the web app.",
};

describe("buildSystemPrompt", () => {
  it("is identical for the same profile, so the cache prefix stays stable", () => {
    expect(buildSystemPrompt(profile)).toBe(
      buildSystemPrompt(structuredClone(profile)),
    );
  });

  it("includes the resume, weighted skills and salary floor", () => {
    const p = buildSystemPrompt(profile);
    expect(p).toContain("<resume>\nLed web and mobile teams.\n</resume>");
    expect(p).toContain("- Core: React");
    expect(p).toContain("- Familiar: Kubernetes");
    expect(p).toContain("USD 60,000 per year");
  });
});

describe("buildJobMessage", () => {
  it("lists the job's details", () => {
    const m = buildJobMessage(job);
    expect(m).toContain("Title: Senior Frontend Engineer");
    expect(m).toContain("Location: Worldwide (remote)");
    expect(m).toContain("Salary: not given");
  });

  it("marks truncated descriptions", () => {
    const m = buildJobMessage({
      ...job,
      description: "x".repeat(MAX_DESCRIPTION_CHARS + 10),
    });
    expect(m).toContain("[Description truncated]");
    expect(m.length).toBeLessThan(MAX_DESCRIPTION_CHARS + 500);
  });
});

describe("profileHash", () => {
  it("changes when the profile changes", () => {
    expect(profileHash(profile)).toBe(profileHash(structuredClone(profile)));
    expect(profileHash({ ...profile, yearsExperience: 12 })).not.toBe(
      profileHash(profile),
    );
  });
});
