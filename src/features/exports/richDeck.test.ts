import { describe, expect, it } from "vitest";
import type { StoredAsset } from "@/features/knowledge/types";
import { parseRich } from "./richDeck";

const assets = [{ id: "a1", title: "AR deck", revision: 2, library: "product" }] as unknown as StoredAsset[];
const slide = (o: object) => ({
  layout: "cards",
  title: "T",
  items: [{ heading: "H", body: "b [MISSING: price]" }],
  sources: [1],
  ...o,
});

describe("parseRich", () => {
  it("keeps layouts, derives outline, sources and gaps", () => {
    const d = parseRich(JSON.stringify({ cover: { title: "C" }, slides: [slide({})] }), assets);
    expect(d?.rich.slides[0].layout).toBe("cards");
    expect(d?.slides[0].sources).toEqual(["AR deck (rev 2, product)"]);
    expect(d?.slides[0].gaps).toEqual(["[MISSING: price]"]);
  });
  it("falls back to list for unknown layouts and bad tables, and clamps counts", () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ heading: `H${i}` }));
    const d = parseRich(
      JSON.stringify({
        slides: [slide({ layout: "wow", items: many }), slide({ layout: "table", table: { headers: ["a"] } })],
      }),
      assets,
    );
    expect(d?.rich.slides.map((s) => s.layout)).toEqual(["list", "list"]);
    expect(d?.rich.slides[0].items).toHaveLength(5);
  });
  it("rejects unusable output", () => {
    expect(parseRich("nope", assets)).toBeNull();
    expect(parseRich('{"slides":[{"title":"x","items":[]}]}', assets)).toBeNull();
  });
});

describe("parseRich with web sources", () => {
  it("labels citations beyond the Library files with the web page", () => {
    const d = parseRich(
      JSON.stringify({ slides: [{ layout: "list", title: "T", items: [{ heading: "H" }], sources: [2] }] }),
      assets,
      ["Volopay AR (https://www.volopay.com/ar)"],
    );
    expect(d?.slides[0].sources).toEqual(["Volopay AR (https://www.volopay.com/ar)"]);
  });
});
