import { z } from "zod";

const trimmedList = (max: number) =>
  z
    .array(z.string().max(120))
    .max(max)
    .transform((items) => {
      const seen = new Set<string>();
      const out: string[] = [];
      for (const raw of items) {
        const item = raw.trim();
        const key = item.toLowerCase();
        if (!item || seen.has(key)) continue;
        seen.add(key);
        out.push(item);
      }
      return out;
    });

export const skillSchema = z.object({
  name: z.string().max(60),
  /** 1 = nice to have, 2 = solid, 3 = core strength */
  weight: z.number().int().min(1).max(3),
});

const skillsSchema = z
  .array(skillSchema)
  .max(150)
  .transform((skills) => {
    const byKey = new Map<string, { name: string; weight: number }>();
    for (const s of skills) {
      const name = s.name.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const prev = byKey.get(key);
      if (prev) prev.weight = Math.max(prev.weight, s.weight);
      else byKey.set(key, { name, weight: s.weight });
    }
    return [...byKey.values()];
  });

export const profileInputSchema = z
  .object({
    skills: skillsSchema,
    roles: trimmedList(30),
    yearsExperience: z.number().int().min(0).max(60).nullable(),
    locations: trimmedList(20),
    includeRemote: z.boolean(),
    minSalaryUsd: z.number().int().min(0).nullable(),
    resumeText: z.string().max(50_000).nullable(),
  })
  .refine((p) => p.locations.length > 0 || p.includeRemote, {
    message: "Add at least one location, or include remote jobs.",
    path: ["locations"],
  });

export type ProfileInput = z.infer<typeof profileInputSchema>;
export type Skill = z.infer<typeof skillSchema>;
