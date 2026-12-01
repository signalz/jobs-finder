import { htmlToText } from "@/lib/pipeline/text";
import { getJson, toDate } from "./http";
import type { JobSource, RawJob } from "./types";

export interface RemoteOkJob {
  id: string;
  url: string;
  position: string;
  company: string;
  location?: string;
  tags?: string[];
  description?: string;
  salary_min?: number;
  salary_max?: number;
  epoch?: number;
  date?: string;
}

export function mapRemoteOk(j: RemoteOkJob): RawJob {
  return {
    source: "remoteok",
    externalId: String(j.id),
    url: j.url,
    title: j.position.trim(),
    company: j.company.trim(),
    location: j.location?.trim() || undefined,
    remote: true,
    description: htmlToText(j.description),
    tags: j.tags ?? [],
    salaryMin: j.salary_min || undefined,
    salaryMax: j.salary_max || undefined,
    salaryCurrency: j.salary_min || j.salary_max ? "USD" : undefined,
    postedAt: j.epoch ? new Date(j.epoch * 1000) : toDate(j.date),
  };
}

/** Remote OK's terms ask for a link back to Remote OK as the source. */
export const remoteok: JobSource = {
  id: "remoteok",
  name: "Remote OK",
  kind: "api",
  homepage: "https://remoteok.com",
  minIntervalMinutes: 60,
  isConfigured: () => true,
  async fetch(_query, signal) {
    const data = await getJson<unknown[]>("https://remoteok.com/api", signal);
    // The first element is a legal notice, not a job.
    return data
      .filter(
        (d): d is RemoteOkJob =>
          typeof d === "object" && d !== null && "position" in d,
      )
      .map(mapRemoteOk);
  },
};
