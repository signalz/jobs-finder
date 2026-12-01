import { htmlToText } from "@/lib/pipeline/text";
import { getJson, toDate } from "./http";
import type { JobSource, RawJob } from "./types";

export interface RemotiveJob {
  id: number;
  url: string;
  title: string;
  company_name: string;
  tags?: string[];
  publication_date?: string;
  candidate_required_location?: string;
  salary?: string;
  description?: string;
}

export function mapRemotive(j: RemotiveJob): RawJob {
  return {
    source: "remotive",
    externalId: String(j.id),
    url: j.url,
    title: j.title.trim(),
    company: j.company_name.trim(),
    location: j.candidate_required_location?.trim() || undefined,
    remote: true,
    description: htmlToText(j.description),
    tags: j.tags ?? [],
    salaryText: j.salary?.trim() || undefined,
    postedAt: toDate(j.publication_date),
  };
}

/** Remotive asks API users to fetch at most a few times a day and to link back. */
export const remotive: JobSource = {
  id: "remotive",
  name: "Remotive",
  kind: "api",
  homepage: "https://remotive.com",
  minIntervalMinutes: 6 * 60,
  isConfigured: () => true,
  async fetch(_query, signal) {
    const data = await getJson<{ jobs: RemotiveJob[] }>(
      "https://remotive.com/api/remote-jobs?category=software-dev",
      signal,
    );
    return data.jobs.map(mapRemotive);
  },
};
