import type Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it, vi } from "vitest";
import { MatchError, scoreJobWithClaude } from "./claude";

const job = {
  title: "Senior Frontend Engineer",
  company: "Acme",
  location: "Worldwide",
  remote: true,
  salaryText: null,
  salaryMin: null,
  salaryMax: null,
  salaryCurrency: null,
  tags: [],
  description: "React",
};

const parsed = {
  score: 88.4,
  summary: "Strong fit.",
  matched: [
    "React",
    "Leadership",
    "TypeScript",
    "Next.js",
    "Testing",
    "CI/CD",
    "Extra",
  ],
  missing: ["GraphQL"],
  eligibility: "eligible" as const,
  eligibilityNote: "Worldwide remote",
};

function fakeClient(response: Record<string, unknown>) {
  const parse = vi.fn().mockResolvedValue({
    model: "claude-opus-5-5",
    stop_reason: "end_turn",
    stop_details: null,
    parsed_output: parsed,
    usage: {
      input_tokens: 300,
      output_tokens: 150,
      cache_creation_input_tokens: 0,
      cache_read_input_tokens: 900,
    },
    ...response,
  });
  return {
    client: { beta: { messages: { parse } } } as unknown as Anthropic,
    parse,
  };
}

describe("scoreJobWithClaude", () => {
  it("caches the system prompt, uses low effort and the default refusal fallback", async () => {
    const { client, parse } = fakeClient({});
    await scoreJobWithClaude(client, "claude-opus-5-5", "SYSTEM", job);
    const req = parse.mock.calls[0][0];
    expect(req.model).toBe("claude-opus-5-5");
    expect(req.system).toEqual([
      { type: "text", text: "SYSTEM", cache_control: { type: "ephemeral" } },
    ]);
    expect(req.output_config.effort).toBe("low");
    expect(req.output_config.format).toBeDefined();
    expect(req.fallbacks).toBe("default");
    expect(req.betas).toEqual(["server-side-fallback-2026-07-01"]);
  });

  it("leaves out fallbacks for models without them", async () => {
    const { client, parse } = fakeClient({ model: "claude-haiku-5-5" });
    await scoreJobWithClaude(client, "claude-haiku-5-5", "SYSTEM", job);
    expect(parse.mock.calls[0][0].fallbacks).toBeUndefined();
  });

  it("rounds the score, trims lists and reports usage", async () => {
    const { client } = fakeClient({});
    const out = await scoreJobWithClaude(
      client,
      "claude-opus-5-5",
      "SYSTEM",
      job,
    );
    expect(out.result.score).toBe(88);
    expect(out.result.matched).toHaveLength(6);
    expect(out.usage).toEqual({
      input: 300,
      output: 150,
      cacheWrite: 0,
      cacheRead: 900,
    });
  });

  it("caps restricted jobs at 30", async () => {
    const { client } = fakeClient({
      parsed_output: { ...parsed, eligibility: "restricted" },
    });
    const out = await scoreJobWithClaude(
      client,
      "claude-opus-5-5",
      "SYSTEM",
      job,
    );
    expect(out.result.score).toBe(30);
  });

  it("turns refusals and unparsed output into MatchError", async () => {
    const refused = fakeClient({
      stop_reason: "refusal",
      stop_details: { category: "cyber" },
      parsed_output: null,
    });
    await expect(
      scoreJobWithClaude(refused.client, "claude-opus-5-5", "S", job),
    ).rejects.toThrow(MatchError);
    const empty = fakeClient({ parsed_output: null });
    await expect(
      scoreJobWithClaude(empty.client, "claude-opus-5-5", "S", job),
    ).rejects.toThrow("expected format");
  });
});
