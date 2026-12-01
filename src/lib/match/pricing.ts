/** USD per million tokens. Cache writes use the 5-minute TTL rate. Estimates only. */
const prices: Record<
  string,
  { input: number; output: number; cacheWrite: number; cacheRead: number }
> = {
  "claude-opus-5-5": { input: 4, output: 20, cacheWrite: 5, cacheRead: 0.2 },
  "claude-sonnet-5-5": {
    input: 2,
    output: 10,
    cacheWrite: 2.5,
    cacheRead: 0.1,
  },
  "claude-haiku-5-5": {
    input: 0.1,
    output: 0.5,
    cacheWrite: 0.125,
    cacheRead: 0.01,
  },
};

export interface TokenUsage {
  input: number;
  output: number;
  cacheWrite: number;
  cacheRead: number;
}

export const emptyUsage = (): TokenUsage => ({
  input: 0,
  output: 0,
  cacheWrite: 0,
  cacheRead: 0,
});

/** Estimated cost in USD, or null for a model without a known price. */
export function estimateCostUsd(model: string, u: TokenUsage): number | null {
  const p = prices[model];
  if (!p) return null;
  return (
    (u.input * p.input +
      u.output * p.output +
      u.cacheWrite * p.cacheWrite +
      u.cacheRead * p.cacheRead) /
    1e6
  );
}
