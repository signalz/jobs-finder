import companies from "../../../config/companies.json";
import { getJson, mapLimit, toDate } from "./http";
import type { JobSource, RawJob } from "./types";

export interface AshbyJob {
  id: string;
  title: string;
  jobUrl: string;
  location?: string;
  secondaryLocations?: { location?: string }[];
  isRemote?: boolean | null;
  workplaceType?: string | null;
  descriptionPlain?: string;
  department?: string;
  publishedAt?: string;
  isListed?: boolean;
  compensation?: { scrapeableCompensationSalarySummary?: string | null } | null;
}

/** Ashby's job board API has no company name, so show the slug in title case. */
export const companyFromSlug = (slug: string) =>
  slug
    .split(/[-_]/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

export function mapAshby(j: AshbyJob, company: string): RawJob {
  const places = [
    j.location,
    ...(j.secondaryLocations ?? []).map((s) => s.location),
  ]
    .map((p) => p?.trim())
    .filter((p): p is string => Boolean(p));
  const location = places.join("; ");
  return {
    source: "ashby",
    externalId: `${company}:${j.id}`,
    url: j.jobUrl,
    title: j.title.trim(),
    company: companyFromSlug(company),
    location: location || undefined,
    remote:
      Boolean(j.isRemote) ||
      j.workplaceType === "Remote" ||
      /\bremote\b/i.test(location),
    description: j.descriptionPlain ?? "",
    tags: j.department ? [j.department] : [],
    salaryText:
      j.compensation?.scrapeableCompensationSalarySummary ?? undefined,
    postedAt: toDate(j.publishedAt),
  };
}

export const ashby: JobSource = {
  id: "ashby",
  name: "Ashby boards",
  kind: "api",
  homepage: "https://www.ashbyhq.com",
  minIntervalMinutes: 60,
  isConfigured: () => companies.ashby.length > 0,
  async fetch(_query, signal) {
    const { results, errors } = await mapLimit(
      companies.ashby,
      4,
      async (company) => {
        const data = await getJson<{ jobs: AshbyJob[] }>(
          `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(company)}?includeCompensation=true`,
          signal,
        );
        return data.jobs
          .filter((j) => j.isListed !== false)
          .map((j) => mapAshby(j, company));
      },
    );
    if (results.length === 0 && errors.length > 0) throw errors[0].error;
    return results.flat();
  },
};
