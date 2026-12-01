/**
 * Load a profile from a JSON file into the local database.
 *
 *   npm run profile:seed                    # reads data/profile.json
 *   npm run profile:seed -- path/to/file.json
 *
 * data/ is gitignored, so personal details in data/profile.json never reach the repo.
 * See profile.example.json for the format.
 */
import { readFile } from "node:fs/promises";
import { db } from "../src/lib/db/client";
import { rescoreAll } from "../src/lib/pipeline/ingest";
import { writeProfile } from "../src/lib/profile/repo";
import { profileInputSchema } from "../src/lib/profile/schema";

const path = process.argv[2] ?? "data/profile.json";

const json: unknown = JSON.parse(await readFile(path, "utf8"));
const result = profileInputSchema.safeParse(json);
if (!result.success) {
  console.error(`Invalid profile in ${path}:`);
  for (const issue of result.error.issues) {
    console.error(`  ${issue.path.join(".") || "(root)"}: ${issue.message}`);
  }
  process.exit(1);
}

await writeProfile(db, result.data);
const rescored = await rescoreAll(db, result.data);
const p = result.data;
console.log(
  `Saved profile from ${path}: ${p.skills.length} skills, ${p.roles.length} roles, ` +
    `locations [${p.locations.join(", ")}]${p.includeRemote ? " + remote" : ""}. ` +
    `Re-scored ${rescored} stored jobs.`,
);
