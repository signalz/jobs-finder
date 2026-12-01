/**
 * Score the best keyword-matched jobs with Claude.
 *
 *   npm run match                 # top 30 jobs without a current Claude score
 *   npm run match -- --limit 10
 *
 * Needs ANTHROPIC_API_KEY in .env.local. Model: JOBS_FINDER_MODEL (default claude-opus-5-5).
 */
import { db } from "../src/lib/db/client";
import { runMatch } from "../src/lib/match/run";

const i = process.argv.indexOf("--limit");
const limit = i > -1 ? Number(process.argv[i + 1]) : 30;
if (!Number.isInteger(limit) || limit < 1) {
  console.error("--limit must be a positive whole number");
  process.exit(1);
}

let r: Awaited<ReturnType<typeof runMatch>>;
try {
  r = await runMatch(db, { limit });
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
console.log(`Model: ${r.model}`);
console.log(
  `Scored ${r.scored} of ${r.candidates} jobs${r.failed.length ? `, ${r.failed.length} failed` : ""}.`,
);
for (const f of r.failed) console.log(`  ✗ ${f.title}: ${f.error}`);
const u = r.usage;
console.log(
  `Tokens: ${u.input} input, ${u.cacheRead} cached, ${u.cacheWrite} cache-write, ${u.output} output` +
    (r.estimatedCostUsd !== null
      ? ` · about $${r.estimatedCostUsd.toFixed(3)}`
      : ""),
);
