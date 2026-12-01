import { describe, expect, it } from "vitest";
import type { RawJob } from "@/lib/sources/types";
import { prepareJobs } from "./ingest";

const profile = {
  skills: [{ name: "React", weight: 3 }],
  roles: [],
  yearsExperience: 13,
  locations: ["Vietnam"],
  includeRemote: true,
  minSalaryUsd: null,
  resumeText: null,
};

const job = (over: Partial<RawJob>): RawJob => ({
  source: "test",
  externalId: "1",
  url: "https://example.com/1",
  title: "Senior Frontend Engineer",
  company: "Acme",
  ...over,
});

describe("prepareJobs", () => {
  it("keeps relevant jobs that fit a location, with a fit label and score", () => {
    const out = prepareJobs(
      [
        job({ location: "Hanoi, Vietnam", description: "React" }),
        job({ externalId: "2", location: "Worldwide", remote: true }),
      ],
      profile,
    );
    expect(out.map((p) => p.fit)).toEqual(["local", "remote-anywhere"]);
    expect(out[0].matched).toEqual(["React"]);
  });

  it("drops irrelevant titles and places outside the profile", () => {
    const out = prepareJobs(
      [
        job({ title: "Account Executive", location: "Vietnam" }),
        job({ location: "US Only", remote: true }),
        job({ location: "Berlin" }),
      ],
      profile,
    );
    expect(out).toEqual([]);
  });

  it("keeps old company-board postings, which are still open", () => {
    const out = prepareJobs(
      [job({ location: "Vietnam", postedAt: new Date("2025-01-01") })],
      profile,
    );
    expect(out).toHaveLength(1);
  });
});
