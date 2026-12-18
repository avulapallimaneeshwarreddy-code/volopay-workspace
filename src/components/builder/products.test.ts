import { describe, expect, it } from "vitest";
import { autoSelect, matchesProduct } from "./products";

const a = (title: string, tags: string[] = [], product?: string) => ({
  title,
  tags,
  product,
  publishState: "live" as const,
});

describe("product auto-select", () => {
  it("matches on title, product and tags by whole word", () => {
    expect(matchesProduct(a("Cards product overview"), "Cards")).toBe(true);
    expect(matchesProduct(a("Overview", ["accounts receivable"]), "AR")).toBe(true);
    expect(matchesProduct(a("Quarterly brand guide"), "AR")).toBe(false);
    expect(matchesProduct(a("Approach to hardware"), "AR")).toBe(false);
  });
  it("skips archived files", () => {
    const list = [a("AP automation guide"), { ...a("Old AP guide"), publishState: "archived" as const }];
    expect(autoSelect(list, "AP")).toHaveLength(1);
  });
});
