/**
 * Fetch jobs from all enabled sources.
 *
 *   npm run fetch                  # respects each source's minimum interval
 *   npm run fetch -- --force       # ignore intervals
 *   npm run fetch -- remotive ashby
 */
import { db } from "../src/lib/db/client";
import { runFetch } from "../src/lib/pipeline/run";

const args = process.argv.slice(2);
const force = args.includes("--force");
const only = args.filter((a) => !a.startsWith("--"));

const reports = await runFetch(db, {
  force,
  only: only.length ? only : undefined,
});
let failed = false;
for (const r of reports) {
  if (r.status === "ok") {
    console.log(
      `✓ ${r.name.padEnd(18)} ${r.found} found, ${r.kept} kept, ${r.inserted} new  (${r.ms} ms)`,
    );
  } else if (r.status === "skipped") {
    console.log(`– ${r.name.padEnd(18)} skipped: ${r.reason}`);
  } else {
    failed = true;
    console.log(`✗ ${r.name.padEnd(18)} ${r.error}`);
  }
}
process.exit(failed ? 1 : 0);
