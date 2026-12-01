import type { Skill } from "@/lib/profile/schema";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Regex for a skill name that ignores case and punctuation variants,
 * e.g. "Next.js" also matches "nextjs" and "next js", and "Java" doesn't match "JavaScript".
 */
export function skillPattern(name: string): RegExp {
  const base = name.trim().toLowerCase();
  const variants = new Set([base]);
  if (/[.\s-]/.test(base)) {
    variants.add(base.replace(/[.\s-]+/g, ""));
    variants.add(base.replace(/[.\s-]+/g, " "));
  }
  if (base.endsWith(".js")) variants.add(base.slice(0, -3));
  const alt = [...variants]
    .map((v) => escape(v).replace(/\\? /g, "[\\s.-]?"))
    .join("|");
  return new RegExp(`(?<![a-z0-9])(?:${alt})(?![a-z0-9])`, "i");
}

const domainTitle =
  /\b(front[- ]?end|web|react|react native|mobile|full[- ]?stack|ui|javascript|typescript)\b/i;
const seniorTitle =
  /\b(senior|sr\.?|lead|staff|principal|head|manager|architect|director)\b/i;
const juniorTitle =
  /\b(junior|jr\.?|intern|graduate|entry[- ]level|associate)\b|\b(engineer|developer) (i|1)\b/i;

export interface ScoreInput {
  title: string;
  description?: string | null;
  tags?: string[];
  salaryMax?: number | null;
  salaryCurrency?: string | null;
}

export interface ScoreProfile {
  skills: Skill[];
  yearsExperience: number | null;
  minSalaryUsd: number | null;
}

export interface ScoreResult {
  score: number;
  matched: string[];
}

/**
 * Keyword match score, 0–100:
 * - up to 60 for weighted skills found in the title, tags or description (title hits count double)
 * - +20 when the title names a frontend / web / mobile / full-stack domain
 * - +10 for a senior title (or −25 for a junior one) when the profile has 8+ years
 * - −15 when a USD salary is listed and its maximum is below the profile's minimum
 */
export function scoreJob(job: ScoreInput, profile: ScoreProfile): ScoreResult {
  const body = `${(job.tags ?? []).join(" ")}\n${job.description ?? ""}`;
  const totalWeight = profile.skills.reduce((sum, s) => sum + s.weight, 0);
  const target = Math.min(totalWeight, 24) || 1;

  let points = 0;
  const matched: string[] = [];
  for (const skill of profile.skills) {
    const re = skillPattern(skill.name);
    if (re.test(job.title)) {
      points += skill.weight * 2;
      matched.push(skill.name);
    } else if (re.test(body)) {
      points += skill.weight;
      matched.push(skill.name);
    }
  }

  let score = Math.min(points / target, 1) * 60;
  if (domainTitle.test(job.title)) score += 20;

  const experienced = (profile.yearsExperience ?? 0) >= 8;
  if (experienced && seniorTitle.test(job.title)) score += 10;
  if (experienced && juniorTitle.test(job.title)) score -= 25;

  if (
    profile.minSalaryUsd &&
    job.salaryMax &&
    (job.salaryCurrency ?? "USD").toUpperCase() === "USD" &&
    job.salaryMax < profile.minSalaryUsd
  ) {
    score -= 15;
  }

  return { score: Math.round(Math.max(0, Math.min(100, score))), matched };
}
