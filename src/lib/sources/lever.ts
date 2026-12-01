import companies from "../../../config/companies.json";
import { companyFromSlug } from "./ashby";
import { getJson, mapLimit } from "./http";
import type { JobSource, RawJob } from "./types";

export interface LeverPosting {
  id: string;
  text: string;
  hostedUrl: string;
  categories?: { location?: string; allLocations?: string[]; team?: string };
  workplaceType?: string;
  descriptionPlain?: string;
  additionalPlain?: string;
  lists?: { text?: string; content?: string }[];
  createdAt?: number;
}

export function mapLever(p: LeverPosting, company: string): RawJob {
  const places = p.categories?.allLocations?.length
    ? p.categories.allLocations
    : [p.categories?.location].filter((l): l is string => Boolean(l));
  const lists = (p.lists ?? []).map(
    (l) => `${l.text ?? ""}\n${(l.content ?? "").replace(/<[^>]+>/g, " ")}`,
  );
  return {
    source: "lever",
    externalId: `${company}:${p.id}`,
    url: p.hostedUrl,
    title: p.text.trim(),
    company: companyFromSlug(company),
    location: places.join("; ") || undefined,
    remote: p.workplaceType === "remote",
    description: [p.descriptionPlain, ...lists, p.additionalPlain]
      .filter(Boolean)
      .join("\n\n"),
    tags: p.categories?.team ? [p.categories.team] : [],
    postedAt: p.createdAt ? new Date(p.createdAt) : undefined,
  };
}

export const lever: JobSource = {
  id: "lever",
  name: "Lever boards",
  kind: "api",
  homepage: "https://www.lever.co",
  minIntervalMinutes: 60,
  isConfigured: () => companies.lever.length > 0,
  async fetch(_query, signal) {
    const { results, errors } = await mapLimit(
      companies.lever,
      4,
      async (company) => {
        const data = await getJson<LeverPosting[]>(
          `https://api.lever.co/v0/postings/${encodeURIComponent(company)}?mode=json`,
          signal,
        );
        return data.map((p) => mapLever(p, company));
      },
    );
    if (results.length === 0 && errors.length > 0) throw errors[0].error;
    return results.flat();
  },
};
