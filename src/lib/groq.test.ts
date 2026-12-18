import { describe, expect, it } from "vitest";
import { groqComplete } from "./groq";

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status });

describe("groqComplete", () => {
  it("falls back to an available model on 404", async () => {
    const used: string[] = [];
    const f = (async (url: string, init?: RequestInit) => {
      if (String(url).endsWith("/models"))
        return json({ data: [{ id: "whisper-large" }, { id: "openai/gpt-oss-20b" }] });
      const m = JSON.parse(String(init?.body)).model as string;
      used.push(m);
      return m === "openai/gpt-oss-20b"
        ? json({ choices: [{ message: { content: "hi" } }] })
        : json({ error: "model_not_found" }, 404);
    }) as unknown as typeof fetch;
    const r = await groqComplete({ messages: [] }, { env: { GROQ_API_KEY: "k" }, fetchImpl: f });
    expect(r.text).toBe("hi");
    expect(used).toEqual(["llama-3.3-70b-versatile", "openai/gpt-oss-20b"]);
  });
  it("uses the second key when the first is rejected", async () => {
    const f = (async (_u: string, init?: RequestInit) =>
      (init?.headers as Record<string, string>).authorization.endsWith("k2")
        ? json({ choices: [{ message: { content: "ok" } }] })
        : json({}, 401)) as unknown as typeof fetch;
    const r = await groqComplete({ messages: [] }, { env: { GROQ_API_KEY: "k1", GROQ_API_KEY_2: "k2" }, fetchImpl: f });
    expect(r.text).toBe("ok");
  });
  it("reports no key", async () => {
    expect((await groqComplete({ messages: [] }, { env: {} })).error).toBe("no key set");
  });
});
