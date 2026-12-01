import { describe, expect, it } from "vitest";
import { isRelevantTitle } from "./relevance";

describe("isRelevantTitle", () => {
  it.each([
    "Senior Frontend Engineer",
    "Staff Software Engineer, Web",
    "React Native Developer",
    "Engineering Manager (Shared CX)",
    "Technical Lead - Mobile",
    "Full-Stack Engineer",
    "Android Engineer I",
  ])("keeps %s", (title) => {
    expect(isRelevantTitle(title)).toBe(true);
  });

  it.each([
    "Account Executive, CEW",
    "Solutions Engineer",
    "Firmware Engineer I",
    "Embedded Software Engineer I",
    "Software Engineering Intern",
    "Product Designer",
    "Senior Recruiter, Engineering",
    "Produktspezialist:in (German-speaking)",
    "Product Manager, Observability (ex-founder or ex-product engineer)",
    "Senior Developer Relations, Twitter Brand Rep",
    "Staff Developer Advocate – Content",
  ])("drops %s", (title) => {
    expect(isRelevantTitle(title)).toBe(false);
  });
});
