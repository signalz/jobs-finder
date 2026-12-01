import { htmlToText } from "@/lib/pipeline/text";
import { getJson } from "./http";
import type { JobSource, RawJob } from "./types";

export interface ArbeitnowJob {
  slug: string;
  url: string;
  title: string;
  company_name: string;
  location?: string;
  remote?: boolean;
  tags?: string[];
  description?: string;
  created_at?: number;
}

export function mapArbeitnow(j: ArbeitnowJob): RawJob {
  return {
    source: "arbeitnow",
    externalId: j.slug,
    url: j.url,
    title: j.title.trim(),
    company: j.company_name.trim(),
    location: j.location?.trim() || undefined,
    remote: Boolean(j.remote),
    description: htmlToText(j.description),
    tags: j.tags ?? [],
    postedAt: j.created_at ? new Date(j.created_at * 1000) : undefined,
  };
}

export const arbeitnow: JobSource = {
  id: "arbeitnow",
  name: "Arbeitnow",
  kind: "api",
  homepage: "https://www.arbeitnow.com",
  minIntervalMinutes: 60,
  isConfigured: () => true,
  async fetch(_query, signal) {
    const data = await getJson<{ data: ArbeitnowJob[] }>(
      "https://www.arbeitnow.com/api/job-board-api",
      signal,
    );
    return data.data.map(mapArbeitnow);
  },
};
