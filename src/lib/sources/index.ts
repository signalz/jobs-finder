import { arbeitnow } from "./arbeitnow";
import { ashby } from "./ashby";
import { greenhouse } from "./greenhouse";
import { jobicy } from "./jobicy";
import { lever } from "./lever";
import { remoteok } from "./remoteok";
import { remotive } from "./remotive";
import type { JobSource } from "./types";
import { weworkremotely } from "./weworkremotely";

/** All sources. Scraper-kind sources would be listed here but skipped unless enabled. */
export const sources: JobSource[] = [
  remotive,
  remoteok,
  jobicy,
  weworkremotely,
  arbeitnow,
  greenhouse,
  lever,
  ashby,
];

export const sourceById = new Map(sources.map((s) => [s.id, s]));

export type { JobSource, RawJob, SearchQuery } from "./types";
