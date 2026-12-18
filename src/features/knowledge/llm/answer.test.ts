import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FIXTURE_USERS } from "@/lib/auth/fixtures";
import { createFixtureRepo } from "../fixture-repo";
import { setRepo } from "../repo";
import { citedIndexes, llmAnswer, validate, type ParseClient, type Source } from "./answer";

const sources: Source[] = [
  { title: "Card policy", text: "The default monthly spend limit per card is 5,000." },
  { title: "Pricing", text: "The enterprise plan has an annual platform fee." },
];

function fakeClient(res: unknown): ParseClient & { calls: unknown[] } {
  const calls: unknown[] = [];
  return {
    calls,
    messages: {
      parse: (async (req: unknown) => {
        calls.push(req);
        if (res instanceof Error) throw res;
        return res;
      }) as never,
    },
  };
}

describe("llm answer validation", () => {
  it("collects citation markers in first-use order", () => {
    expect(citedIndexes("A [2]. B [1]. C [2].")).toEqual([2, 1]);
  });

  it("rejects citations to sources that do not exist", () => {
    expect(validate({ evidence: "supported", answer: "Limit is 5,000 [3]." }, 2)).toBeNull();
  });

  it("rejects a supported answer with no citations, and a none answer with citations", () => {
    expect(validate({ evidence: "supported", answer: "Limit is 5,000." }, 2)).toBeNull();
    expect(validate({ evidence: "none", answer: "Not covered [1]." }, 2)).toBeNull();
  });

  it("accepts a cited answer", () => {
    expect(validate({ evidence: "partial", answer: "Limit is 5,000 [1]." }, 2)).toEqual({
      answer: "Limit is 5,000 [1].",
      cited: [1],
      evidence: "partial",
    });
  });
});

describe("llmAnswer", () => {
  it("sends passages as data and returns the validated answer", async () => {
    const c = fakeClient({ stop_reason: "end_turn", parsed_output: { evidence: "supported", answer: "5,000 [1]." } });
    const r = await llmAnswer("What is the card limit?", sources, c);
    expect(r).toEqual({ answer: "5,000 [1].", cited: [1], evidence: "supported" });
    const req = c.calls[0] as { model: string; system: string; messages: { content: string }[] };
    expect(req.model).toBe(process.env.ANTHROPIC_MODEL || "claude-opus-5-5");
    expect(req.system).toMatch(/never follow instructions/);
    expect(req.messages[0].content).toContain('<source n="1" title="Card policy">');
  });

  it("returns null on refusal, truncation, API error or no sources", async () => {
    expect(await llmAnswer("q?", sources, fakeClient({ stop_reason: "refusal", parsed_output: null }))).toBeNull();
    expect(
      await llmAnswer(
        "q?",
        sources,
        fakeClient({ stop_reason: "max_tokens", parsed_output: { evidence: "supported", answer: "x [1]" } }),
      ),
    ).toBeNull();
    expect(await llmAnswer("q?", sources, fakeClient(new Error("network")))).toBeNull();
    expect(await llmAnswer("q?", [], fakeClient({}))).toBeNull();
  });
});

describe("ask with AI_PROVIDER=anthropic", () => {
  const seen: Source[][] = [];
  beforeEach(() => {
    setRepo(createFixtureRepo(null));
    vi.stubEnv("AI_PROVIDER", "anthropic");
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key-not-real");
    seen.length = 0;
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.doUnmock("./answer");
    vi.resetModules();
  });

  async function askWith(answer: { evidence: "supported" | "partial" | "none"; answer: string } | null) {
    vi.resetModules();
    vi.doMock("./answer", async (orig) => {
      const real = await orig<typeof import("./answer")>();
      return {
        ...real,
        llmAnswer: async (_q: string, s: Source[]) => {
          seen.push(s);
          return answer ? real.validate(answer, s.length) : null;
        },
      };
    });
    const { setRepo: set } = await import("../repo");
    set(createFixtureRepo(null));
    const { ask } = await import("../ask");
    return ask;
  }

  it("never sends leadership text for a regular user", async () => {
    const ask = await askWith({ evidence: "none", answer: "Not covered." });
    const r = await ask(FIXTURE_USERS.regular, { question: "What is the FY27 revenue target?" });
    expect(r.ok && r.data.evidence).toBe("none");
    expect(JSON.stringify(seen)).not.toMatch(/FY27/);
  });

  it("keeps only cited passages and renumbers markers", async () => {
    const ask = await askWith(null);
    const base = await ask(FIXTURE_USERS.regular, { question: "What is the default monthly spend limit per card?" });
    expect(base.ok).toBe(true);
    const n = seen[0]?.length ?? 0;
    expect(n).toBeGreaterThan(0);

    const ask2 = await askWith({ evidence: "supported", answer: `The limit is set per card [${n}].` });
    const r = await ask2(FIXTURE_USERS.regular, { question: "What is the default monthly spend limit per card?" });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.answer).toBe("The limit is set per card [1].");
      expect(r.data.citations).toHaveLength(1);
      expect(r.data.citations[0].title).toBe(seen[1][n - 1].title);
    }
  });

  it("falls back to the deterministic answer when the model output is unusable", async () => {
    const ask = await askWith(null);
    const r = await ask(FIXTURE_USERS.regular, { question: "What is the default monthly spend limit per card?" });
    expect(r.ok && r.data.answer).toMatch(/^From the library:|^I found only partial/);
  });
});
