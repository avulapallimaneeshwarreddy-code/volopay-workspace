import { describe, expect, it } from "vitest";
import { searchVolopaySite } from "./siteContext";

const fake = (rows: unknown[]) =>
  (async () => new Response(JSON.stringify({ results: rows }))) as unknown as typeof fetch;

describe("searchVolopaySite", () => {
  it("returns [] without a key", async () => {
    expect(await searchVolopaySite("ar", {}, fake([]))).toEqual([]);
  });
  it("keeps only volopay.com pages with text", async () => {
    const out = await searchVolopaySite(
      "ar",
      { TAVILY_API_KEY: "k" },
      fake([
        { url: "https://www.volopay.com/ar", title: "AR", content: "Collections  and cash application" },
        { url: "https://evil.example/volopay.com", title: "x", content: "nope" },
        { url: "https://www.volopay.com/empty", content: "" },
      ]),
    );
    expect(out).toEqual([{ title: "AR", url: "https://www.volopay.com/ar", text: "Collections and cash application" }]);
  });
});
