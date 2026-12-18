import { describe, expect, it } from "vitest";
import type { StoredAsset } from "@/features/knowledge/types";
import { groqOutline, parseSlides } from "./aiOutline";

const assets = [{ id: "a1", title: "AR deck", revision: 2, library: "partnerships" }] as unknown as StoredAsset[];

describe("ai deck outline", () => {
  it("maps model JSON to slides with sources and gaps", () => {
    const o = parseSlides(
      JSON.stringify({ title: "T", slides: [{ heading: "H", bullets: ["x [MISSING: price]"], sources: [1, 9] }] }),
      assets,
    );
    expect(o?.slides[0].sources).toEqual(["AR deck (rev 2, partnerships)"]);
    expect(o?.slides[0].gaps).toEqual(["[MISSING: price]"]);
  });
  it("rejects bad output", () => {
    expect(parseSlides("nope", assets)).toBeNull();
    expect(parseSlides('{"slides":[]}', assets)).toBeNull();
  });
  it("returns null without a key", async () => {
    expect(await groqOutline("r", assets, [], {})).toBeNull();
  });
});
