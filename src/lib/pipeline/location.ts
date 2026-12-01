export type LocationFit = "local" | "remote-anywhere";

const vietnamTerms = [
  "vietnam",
  "viet nam",
  "hanoi",
  "ha noi",
  "ho chi minh",
  "hcmc",
  "saigon",
  "sai gon",
  "da nang",
  "danang",
];

/** Region words that mean a remote job is open to someone working from Vietnam. */
const openRegion =
  /\b(worldwide|anywhere|global|globally|international|apac|asia|asia[- ]pacific|southeast asia|south east asia|sea|gmt ?\+ ?7|utc ?\+ ?7|ict)\b/i;

/** Text that only says "remote", with no region. */
const bareRemote = /^\s*(fully )?remote( job| work| first)?\s*$/i;

function localTerms(locations: string[]): string[] {
  const terms = locations.map((l) => l.toLowerCase().trim()).filter(Boolean);
  if (terms.some((t) => vietnamTerms.includes(t))) terms.push(...vietnamTerms);
  return [...new Set(terms)];
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Decide whether a job fits the profile's places:
 * - "local": an on-site or hybrid job in one of the profile's locations (Vietnam expands to its cities)
 * - "remote-anywhere": remote, and open worldwide / APAC / Asia, to a list of countries that
 *   includes one of the profile's locations, or with no region given
 * - null: neither (e.g. "US Only", "Remote, Japan", an on-site job in Berlin)
 */
export function locationFit(
  job: { location?: string | null; remote?: boolean | null },
  profile: { locations: string[]; includeRemote: boolean },
): LocationFit | null {
  const text = (job.location ?? "").trim();
  const lower = text.toLowerCase();

  const namesLocal = localTerms(profile.locations).some((term) =>
    new RegExp(`(^|[^a-z])${escape(term)}([^a-z]|$)`).test(lower),
  );

  if (!job.remote) return namesLocal ? "local" : null;
  if (!profile.includeRemote) return null;
  if (
    namesLocal ||
    text === "" ||
    bareRemote.test(text) ||
    openRegion.test(text)
  )
    return "remote-anywhere";
  return null;
}
