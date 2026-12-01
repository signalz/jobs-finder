import { createHash } from "node:crypto";
import { z } from "zod";
import type { ProfileInput } from "@/lib/profile/schema";

/** Bump when the prompt or schema changes, so stored scores are treated as stale. */
export const PROMPT_VERSION = 1;

/** Long descriptions are cut to keep cost predictable; the prompt says so when it happens. */
export const MAX_DESCRIPTION_CHARS = 15_000;

export const matchSchema = z.object({
  score: z.number().describe("Overall fit, 0–100, following the rubric"),
  summary: z
    .string()
    .describe("One or two sentences on why, written to the candidate"),
  matched: z
    .array(z.string())
    .describe("Candidate strengths this job asks for"),
  missing: z
    .array(z.string())
    .describe("Requirements the candidate lacks or is weak on"),
  eligibility: z
    .enum(["eligible", "restricted", "unclear"])
    .describe("Can the candidate take this job from their location?"),
  eligibilityNote: z
    .string()
    .describe("Short reason for the eligibility value"),
});

export type MatchResult = z.infer<typeof matchSchema>;

export function profileHash(profile: ProfileInput): string {
  return createHash("sha1")
    .update(JSON.stringify({ v: PROMPT_VERSION, profile }))
    .digest("hex");
}

/**
 * The system prompt holds everything that is the same for every job, so it can be cached:
 * the rubric, the candidate's profile and the resume. It must stay byte-for-byte stable
 * for a given profile (no dates, no random ordering).
 */
export function buildSystemPrompt(profile: ProfileInput): string {
  const skills = [3, 2, 1]
    .map((w) => {
      const names = profile.skills
        .filter((s) => s.weight === w)
        .map((s) => s.name);
      const label = w === 3 ? "Core" : w === 2 ? "Solid" : "Familiar";
      return names.length ? `- ${label}: ${names.join(", ")}` : null;
    })
    .filter(Boolean)
    .join("\n");

  return `You assess how well job postings fit one candidate. For each posting, return a score and a short, honest explanation the candidate can act on.

Rubric for the 0–100 score:
- 85–100: strong fit. The role, seniority and most core requirements match; the candidate should apply.
- 65–84: good fit with gaps the candidate could reasonably cover.
- 40–64: partial fit. Adjacent role, a seniority mismatch, or several missing core requirements.
- 0–39: poor fit. A different specialty or level, or the candidate can't take the job from where they live.

How to judge:
- Weigh the role's main work against the candidate's core skills and recent experience, not keyword overlap. A backend-only or data role is a weak fit for a frontend and mobile lead, even if it mentions TypeScript.
- Compare seniority with the candidate's years of experience and leadership background. Junior roles are a poor fit for a senior candidate.
- Eligibility: the candidate works from the locations below${profile.includeRemote ? " and also accepts remote jobs open to them" : ""}. Mark "restricted" when the posting requires residence, work authorisation or a time zone the candidate can't meet (e.g. US-only, EU work permit, on-site elsewhere), and cap the score at 30. Mark "unclear" when the posting doesn't say.
- "matched" and "missing" list concrete requirements from the posting, in a few words each, most important first. Up to 6 each.
- Don't invent requirements the posting doesn't state.

Candidate:
- Years of experience: ${profile.yearsExperience ?? "not given"}
- Target roles: ${profile.roles.join(", ") || "not given"}
- Locations: ${profile.locations.join(", ") || "none"}${profile.includeRemote ? " (plus remote)" : ""}
- Minimum salary: ${profile.minSalaryUsd ? `USD ${profile.minSalaryUsd.toLocaleString("en-US")} per year` : "not given"}
- Skills:
${skills || "- none given"}

Resume:
<resume>
${profile.resumeText?.trim() || "(no resume provided)"}
</resume>`;
}

export interface JobForPrompt {
  title: string;
  company: string;
  location: string | null;
  remote: boolean;
  salaryText: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  tags: string[];
  description: string | null;
}

export function buildJobMessage(job: JobForPrompt): string {
  const salary =
    job.salaryMin || job.salaryMax
      ? `${job.salaryCurrency ?? ""} ${job.salaryMin ?? "?"}–${job.salaryMax ?? "?"}`.trim()
      : job.salaryText;
  let description = job.description?.trim() || "(no description)";
  if (description.length > MAX_DESCRIPTION_CHARS) {
    description = `${description.slice(0, MAX_DESCRIPTION_CHARS)}\n[Description truncated]`;
  }
  return `Assess this job posting for the candidate.

<job>
Title: ${job.title}
Company: ${job.company}
Location: ${job.location ?? "not given"}${job.remote ? " (remote)" : ""}
Salary: ${salary ?? "not given"}
Tags: ${job.tags.join(", ") || "none"}

${description}
</job>`;
}
