import { describe, expect, it } from "vitest";
import { profileInputSchema } from "./schema";

const base = {
  skills: [{ name: "React", weight: 3 }],
  roles: ["Technical Lead"],
  yearsExperience: 13,
  locations: ["Vietnam"],
  includeRemote: true,
  minSalaryUsd: null,
  resumeText: null,
};

describe("profileInputSchema", () => {
  it("accepts a valid profile", () => {
    expect(profileInputSchema.parse(base)).toEqual(base);
  });

  it("trims names and drops blank entries", () => {
    const out = profileInputSchema.parse({
      ...base,
      skills: [
        { name: "  Next.js ", weight: 2 },
        { name: "   ", weight: 1 },
      ],
      roles: [" Staff Engineer ", ""],
      locations: ["  Hanoi", " "],
    });
    expect(out.skills).toEqual([{ name: "Next.js", weight: 2 }]);
    expect(out.roles).toEqual(["Staff Engineer"]);
    expect(out.locations).toEqual(["Hanoi"]);
  });

  it("merges duplicate skills case-insensitively, keeping the highest weight", () => {
    const out = profileInputSchema.parse({
      ...base,
      skills: [
        { name: "react", weight: 1 },
        { name: "TypeScript", weight: 2 },
        { name: "React", weight: 3 },
      ],
    });
    expect(out.skills).toEqual([
      { name: "react", weight: 3 },
      { name: "TypeScript", weight: 2 },
    ]);
  });

  it("de-duplicates roles and locations case-insensitively", () => {
    const out = profileInputSchema.parse({
      ...base,
      roles: ["Tech Lead", "tech lead"],
      locations: ["Vietnam", "VIETNAM", "Hanoi"],
    });
    expect(out.roles).toEqual(["Tech Lead"]);
    expect(out.locations).toEqual(["Vietnam", "Hanoi"]);
  });

  it("rejects weights outside 1–3", () => {
    expect(
      profileInputSchema.safeParse({
        ...base,
        skills: [{ name: "Go", weight: 4 }],
      }).success,
    ).toBe(false);
    expect(
      profileInputSchema.safeParse({
        ...base,
        skills: [{ name: "Go", weight: 0 }],
      }).success,
    ).toBe(false);
  });

  it("requires at least one location unless remote is included", () => {
    expect(
      profileInputSchema.safeParse({ ...base, locations: [] }).success,
    ).toBe(true);
    const res = profileInputSchema.safeParse({
      ...base,
      locations: [],
      includeRemote: false,
    });
    expect(res.success).toBe(false);
  });

  it("rejects negative experience and salary", () => {
    expect(
      profileInputSchema.safeParse({ ...base, yearsExperience: -1 }).success,
    ).toBe(false);
    expect(
      profileInputSchema.safeParse({ ...base, minSalaryUsd: -5 }).success,
    ).toBe(false);
  });
});
