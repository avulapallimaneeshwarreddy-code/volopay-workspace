import { afterEach, describe, expect, it, vi } from "vitest";
import { groqAnswer } from "./llm/groq";
import { keywordsOf } from "./ask-live";
import { searchWeb } from "./web";

const reply = (content: unknown, finish = "stop") =>
  vi.fn(
    async () =>
      new Response(
        JSON.stringify({ choices: [{ message: { content: JSON.stringify(content) }, finish_reason: finish }] }),
      ),
  );

afterEach(() => vi.restoreAllMocks());

describe("groqAnswer", () => {
  const src = [
    { title: "A", text: "Cards have a limit." },
    { title: "B", text: "Fees apply." },
  ];
  const env = { GROQ_API_KEY: "k" };
  it("returns a cited answer", async () => {
    const r = await groqAnswer("q?", src, env, reply({ evidence: "supported", answer: "Limit exists [2]." }) as never);
    expect(r).toEqual({ answer: "Limit exists [2].", cited: [2], evidence: "supported" });
  });
  it("rejects citations to missing sources and uncited claims", async () => {
    expect(await groqAnswer("q?", src, env, reply({ evidence: "supported", answer: "x [9]" }) as never)).toBeNull();
    expect(await groqAnswer("q?", src, env, reply({ evidence: "supported", answer: "x" }) as never)).toBeNull();
  });
  it("returns null without a key, on truncation or HTTP errors", async () => {
    expect(await groqAnswer("q?", src, {}, reply({}) as never)).toBeNull();
    expect(
      await groqAnswer("q?", src, env, reply({ evidence: "partial", answer: "x [1]" }, "length") as never),
    ).toBeNull();
    expect(await groqAnswer("q?", src, env, (async () => new Response("no", { status: 500 })) as never)).toBeNull();
  });
});

describe("searchWeb", () => {
  it("is off without a key and prefixes Volopay", async () => {
    expect(await searchWeb("pricing", {})).toEqual([]);
    const f = vi.fn(async (_u: unknown, init?: RequestInit) => {
      expect(JSON.parse(String(init?.body)).query).toBe("Volopay pricing");
      return new Response(
        JSON.stringify({
          results: [
            { title: "T", url: "https://x.com/a", content: "c" },
            { url: "http://bad", content: "c" },
          ],
        }),
      );
    });
    const r = await searchWeb("pricing", { TAVILY_API_KEY: "k" }, f as never);
    expect(r).toEqual([{ title: "T", url: "https://x.com/a", text: "c" }]);
  });
});

describe("keywordsOf", () => {
  it("drops stop words", () => expect(keywordsOf("What is the cashback on cards?")).toEqual(["cashback", "cards"]));
});
