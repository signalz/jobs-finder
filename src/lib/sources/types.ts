/** What every source adapter returns, before normalization and de-duplication. */
export interface RawJob {
  source: string;
  externalId: string;
  url: string;
  title: string;
  company: string;
  location?: string;
  remote?: boolean;
  /** Plain text, not HTML. */
  description?: string;
  tags?: string[];
  salaryText?: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  postedAt?: Date;
  raw?: unknown;
}

export interface SearchQuery {
  /** Free-text keywords built from the profile's roles and top skills. */
  keywords: string[];
  locations: string[];
  includeRemote: boolean;
}

export interface JobSource {
  /** Stable id stored in `listings.source`, e.g. "jsearch". */
  id: string;
  name: string;
  /**
   * "api" and "feed" sources use official endpoints and are on by default.
   * "scraper" sources may break a site's terms and stay off unless enabled explicitly.
   */
  kind: "api" | "feed" | "scraper";
  /** False when a required API key is missing; the source is then skipped. */
  isConfigured(): boolean;
  /** Minimum minutes between automatic fetches, to respect the source's rate limits. */
  minIntervalMinutes: number;
  /** Shown next to each job, as some sources ask for a link back. */
  homepage: string;
  fetch(query: SearchQuery, signal?: AbortSignal): Promise<RawJob[]>;
}
