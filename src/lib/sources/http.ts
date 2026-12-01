/** Generic client name: no personal details go to job sites. */
export const USER_AGENT =
  "jobs-finder/0.1 (personal job search tool; runs locally)";

export async function getJson<T>(
  url: string,
  signal?: AbortSignal,
): Promise<T> {
  const timeout = AbortSignal.timeout(30_000);
  const res = await fetch(url, {
    headers: { "user-agent": USER_AGENT, accept: "application/json" },
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!res.ok)
    throw new Error(
      `${res.status} ${res.statusText} from ${new URL(url).host}`,
    );
  return (await res.json()) as T;
}

/** Run `fn` over items with at most `limit` in flight. Failures are collected, not thrown. */
export async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<{ results: R[]; errors: { item: T; error: unknown }[] }> {
  const results: R[] = [];
  const errors: { item: T; error: unknown }[] = [];
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const item = items[next++];
      try {
        results.push(await fn(item));
      } catch (error) {
        errors.push({ item, error });
      }
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker),
  );
  return { results, errors };
}

export const toDate = (
  v: string | number | null | undefined,
): Date | undefined => {
  if (v === null || v === undefined || v === "") return undefined;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d;
};
