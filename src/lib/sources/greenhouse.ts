import companies from "../../../config/companies.json";
import { htmlToText } from "@/lib/pipeline/text";
import { getJson, mapLimit, toDate } from "./http";
import type { JobSource, RawJob } from "./types";

export interface GreenhouseJob {
  id: number;
  title: string;
  absolute_url: string;
  company_name?: string;
  location?: { name?: string };
  offices?: { name?: string }[];
  content?: string;
  first_published?: string;
  updated_at?: string;
}

export function mapGreenhouse(j: GreenhouseJob, board: string): RawJob {
  const places = [j.location?.name, ...(j.offices ?? []).map((o) => o.name)]
    .map((p) => p?.trim())
    .filter((p): p is string => Boolean(p));
  const location = [...new Set(places)].join("; ");
  return {
    source: "greenhouse",
    externalId: `${board}:${j.id}`,
    url: j.absolute_url,
    title: j.title.trim(),
    company: j.company_name?.trim() || board,
    location: location || undefined,
    remote: /\bremote\b/i.test(location),
    description: htmlToText(j.content),
    postedAt: toDate(j.first_published ?? j.updated_at),
  };
}

export const greenhouse: JobSource = {
  id: "greenhouse",
  name: "Greenhouse boards",
  kind: "api",
  homepage: "https://www.greenhouse.com",
  minIntervalMinutes: 60,
  isConfigured: () => companies.greenhouse.length > 0,
  async fetch(_query, signal) {
    const { results, errors } = await mapLimit(
      companies.greenhouse,
      4,
      async (board) => {
        const data = await getJson<{ jobs: GreenhouseJob[] }>(
          `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(board)}/jobs?content=true`,
          signal,
        );
        return data.jobs.map((j) => mapGreenhouse(j, board));
      },
    );
    if (results.length === 0 && errors.length > 0) throw errors[0].error;
    return results.flat();
  },
};
