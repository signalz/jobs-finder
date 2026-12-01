import { htmlToText } from "@/lib/pipeline/text";
import { getJson, toDate } from "./http";
import type { JobSource, RawJob } from "./types";

export interface JobicyJob {
  id: number;
  url: string;
  jobTitle: string;
  companyName: string;
  jobGeo?: string;
  jobIndustry?: string[];
  jobLevel?: string;
  jobDescription?: string;
  pubDate?: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
}

export function mapJobicy(j: JobicyJob): RawJob {
  return {
    source: "jobicy",
    externalId: String(j.id),
    url: j.url,
    title: htmlToText(j.jobTitle),
    company: htmlToText(j.companyName),
    // Jobicy separates countries with a comma and extra spaces.
    location: j.jobGeo?.replace(/,\s+/g, ", ").trim() || undefined,
    remote: true,
    description: htmlToText(j.jobDescription),
    tags: [
      ...(j.jobIndustry ?? []).map(htmlToText),
      ...(j.jobLevel ? [j.jobLevel] : []),
    ],
    salaryMin: j.salaryMin || undefined,
    salaryMax: j.salaryMax || undefined,
    salaryCurrency:
      j.salaryMin || j.salaryMax ? (j.salaryCurrency ?? "USD") : undefined,
    postedAt: toDate(j.pubDate),
  };
}

/** Remote jobs open to Asia-Pacific (including "Anywhere"), in software development. */
export const jobicy: JobSource = {
  id: "jobicy",
  name: "Jobicy",
  kind: "api",
  homepage: "https://jobicy.com",
  // Jobicy asks clients not to poll more than a few times a day.
  minIntervalMinutes: 6 * 60,
  isConfigured: () => true,
  async fetch(_query, signal) {
    const data = await getJson<{ jobs?: JobicyJob[] }>(
      "https://jobicy.com/api/v2/remote-jobs?count=100&geo=apac&industry=dev",
      signal,
    );
    return (data.jobs ?? []).map(mapJobicy);
  },
};
