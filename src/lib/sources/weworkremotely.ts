import { decodeEntities, htmlToText } from "@/lib/pipeline/text";
import { USER_AGENT, toDate } from "./http";
import type { JobSource, RawJob } from "./types";

const CATEGORIES = [
  "remote-front-end-programming-jobs",
  "remote-full-stack-programming-jobs",
];

function tag(item: string, name: string): string | undefined {
  const m = item.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  if (!m) return undefined;
  const value = m[1].replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, "$1").trim();
  return value ? decodeEntities(value) : undefined;
}

/** Parse a We Work Remotely RSS feed. Titles look like "Company: Job title". */
export function parseWwrRss(xml: string): RawJob[] {
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  const jobs: RawJob[] = [];
  for (const item of items) {
    const fullTitle = tag(item, "title");
    const link = tag(item, "link") ?? tag(item, "guid");
    if (!fullTitle || !link) continue;
    const sep = fullTitle.indexOf(": ");
    const company = sep > 0 ? fullTitle.slice(0, sep) : "Unknown";
    const title = sep > 0 ? fullTitle.slice(sep + 2) : fullTitle;
    const skills = tag(item, "skills");
    jobs.push({
      source: "weworkremotely",
      externalId: link.replace(/^https?:\/\/[^/]+/, ""),
      url: link,
      title: title.trim(),
      company: company.trim(),
      location:
        [tag(item, "region"), tag(item, "country")]
          .filter(Boolean)
          .join(", ") || undefined,
      remote: true,
      description: htmlToText(tag(item, "description")),
      tags: [
        tag(item, "category"),
        ...(skills ? skills.split(/,\s*/) : []),
      ].filter((t): t is string => Boolean(t)),
      postedAt: toDate(tag(item, "pubDate")),
    });
  }
  return jobs;
}

export const weworkremotely: JobSource = {
  id: "weworkremotely",
  name: "We Work Remotely",
  kind: "feed",
  homepage: "https://weworkremotely.com",
  minIntervalMinutes: 60,
  isConfigured: () => true,
  async fetch(_query, signal) {
    const feeds = await Promise.all(
      CATEGORIES.map(async (c) => {
        const timeout = AbortSignal.timeout(30_000);
        const res = await fetch(
          `https://weworkremotely.com/categories/${c}.rss`,
          {
            headers: { "user-agent": USER_AGENT },
            signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
          },
        );
        if (!res.ok)
          throw new Error(
            `${res.status} ${res.statusText} from weworkremotely.com`,
          );
        return parseWwrRss(await res.text());
      }),
    );
    return feeds.flat();
  },
};
