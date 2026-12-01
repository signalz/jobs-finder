import { describe, expect, it } from "vitest";
import { mapArbeitnow } from "./arbeitnow";
import { companyFromSlug, mapAshby } from "./ashby";
import { mapGreenhouse } from "./greenhouse";
import { mapJobicy } from "./jobicy";
import { mapLever } from "./lever";
import { mapRemoteOk } from "./remoteok";
import { mapRemotive } from "./remotive";
import { parseWwrRss } from "./weworkremotely";

describe("source mappers", () => {
  it("maps Remotive jobs as remote with their required location", () => {
    const j = mapRemotive({
      id: 1,
      url: "https://remotive.com/remote-jobs/x-1",
      title: " Senior React Developer ",
      company_name: "Lemon.io ",
      candidate_required_location: "LATAM, Europe, USA, Canada, APAC",
      tags: ["react"],
      publication_date: "2026-11-10T09:00:00",
      description: "<p>React &amp; TypeScript</p>",
      salary: "",
    });
    expect(j).toMatchObject({
      source: "remotive",
      externalId: "1",
      title: "Senior React Developer",
      company: "Lemon.io",
      remote: true,
      description: "React & TypeScript",
      salaryText: undefined,
    });
  });

  it("maps Remote OK salaries as USD and the epoch as the posted date", () => {
    const j = mapRemoteOk({
      id: "9",
      url: "https://remoteok.com/remote-jobs/9",
      position: "Frontend Engineer",
      company: "Acme",
      location: "Asia",
      salary_min: 50_000,
      salary_max: 70_000,
      epoch: 1_796_000_000,
    });
    expect(j.salaryCurrency).toBe("USD");
    expect(j.salaryMax).toBe(70_000);
    expect(j.postedAt?.getTime()).toBe(1_796_000_000_000);
  });

  it("maps Arbeitnow's remote flag", () => {
    const j = mapArbeitnow({
      slug: "s",
      url: "u",
      title: "Dev",
      company_name: "C",
      remote: true,
      created_at: 1,
    });
    expect(j.remote).toBe(true);
    expect(j.externalId).toBe("s");
  });

  it("combines Greenhouse location and offices, decodes escaped content, prefixes the board", () => {
    const j = mapGreenhouse(
      {
        id: 42,
        title: "Staff Software Engineer",
        absolute_url: "https://job-boards.greenhouse.io/axon/jobs/42",
        company_name: "Axon",
        location: { name: "Ho Chi Minh City, Vietnam" },
        offices: [
          { name: "Vietnam-Ho Chi Minh City Office" },
          { name: "Ho Chi Minh City, Vietnam" },
        ],
        content: "&lt;p&gt;Build things&lt;/p&gt;",
        first_published: "2026-02-24T10:00:00-05:00",
      },
      "axon",
    );
    expect(j.externalId).toBe("axon:42");
    expect(j.location).toBe(
      "Ho Chi Minh City, Vietnam; Vietnam-Ho Chi Minh City Office",
    );
    expect(j.remote).toBe(false);
    expect(j.description).toBe("Build things");
  });

  it("maps Lever workplace type and all locations", () => {
    const j = mapLever(
      {
        id: "abc",
        text: "Web Engineer",
        hostedUrl: "https://jobs.lever.co/acme/abc",
        categories: {
          location: "London",
          allLocations: ["London", "Remote - Worldwide"],
          team: "Web",
        },
        workplaceType: "remote",
        descriptionPlain: "Intro",
        lists: [{ text: "You have", content: "<li>React</li>" }],
        createdAt: 1_700_000_000_000,
      },
      "acme-labs",
    );
    expect(j).toMatchObject({
      externalId: "acme-labs:abc",
      company: "Acme Labs",
      location: "London; Remote - Worldwide",
      remote: true,
      tags: ["Web"],
    });
    expect(j.description).toContain("React");
  });

  it("maps Ashby jobs with secondary locations and a readable company name", () => {
    const j = mapAshby(
      {
        id: "x",
        title: "Software Engineer",
        jobUrl: "https://jobs.ashbyhq.com/supabase/x",
        location: "Remote, Global",
        secondaryLocations: [{ location: "Remote, APAC" }],
        isRemote: null,
        workplaceType: null,
        compensation: { scrapeableCompensationSalarySummary: "$150K – $200K" },
      },
      "supabase",
    );
    expect(j.company).toBe("Supabase");
    expect(j.location).toBe("Remote, Global; Remote, APAC");
    expect(j.remote).toBe(true);
    expect(j.salaryText).toBe("$150K – $200K");
    expect(companyFromSlug("grafana-labs")).toBe("Grafana Labs");
  });

  it("maps Jobicy jobs and tidies the country list", () => {
    const j = mapJobicy({
      id: 7,
      url: "https://jobicy.com/jobs/7",
      jobTitle: "Senior Frontend Engineer &amp; Lead",
      companyName: "Acme",
      jobGeo: "Singapore,  Vietnam",
      jobIndustry: ["Software Engineering"],
      jobLevel: "Senior",
    });
    expect(j.title).toBe("Senior Frontend Engineer & Lead");
    expect(j.location).toBe("Singapore, Vietnam");
    expect(j.tags).toEqual(["Software Engineering", "Senior"]);
  });
});

describe("parseWwrRss", () => {
  const xml = `<?xml version="1.0"?><rss><channel>
    <item>
      <title>Acme Inc: Senior Frontend Engineer</title>
      <region>Anywhere in the World</region>
      <country></country>
      <skills>React, TypeScript</skills>
      <category>Front-End Programming</category>
      <description>&lt;p&gt;Join us &amp;amp; build&lt;/p&gt;</description>
      <pubDate>Mon, 30 Nov 2026 20:40:42 +0000</pubDate>
      <guid>https://weworkremotely.com/remote-jobs/acme-senior-frontend</guid>
      <link>https://weworkremotely.com/remote-jobs/acme-senior-frontend</link>
    </item>
    <item><title>No link here</title></item>
  </channel></rss>`;

  it("splits company from title and reads region, skills and date", () => {
    const jobs = parseWwrRss(xml);
    expect(jobs).toHaveLength(1);
    expect(jobs[0]).toMatchObject({
      source: "weworkremotely",
      externalId: "/remote-jobs/acme-senior-frontend",
      company: "Acme Inc",
      title: "Senior Frontend Engineer",
      location: "Anywhere in the World",
      remote: true,
      description: "Join us & build",
      tags: ["Front-End Programming", "React", "TypeScript"],
    });
    expect(jobs[0].postedAt?.toISOString()).toBe("2026-11-30T20:40:42.000Z");
  });
});
