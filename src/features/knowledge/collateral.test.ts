import { describe, expect, it } from "vitest";
import { chunkText, textToPieces } from "./chunk";
import { parseCollateralConfig, scrubPersonalNames, titleFromFilename } from "./collateral";
import { parseDesignConfig } from "./design-collateral";

// Synthetic sample data only. Real seed data lives in a private, gitignored collateral-seed.json.
const SAMPLE = {
  collateral: {
    tags: ["marketing"],
    product: "Sample platform",
    externalMd: ["facts.md"],
    pdfs: [{ file: "a.pdf", title: "A", tags: ["x"], description: [{ section: "S", text: "Sample text." }] }],
    scrubRules: [
      { pattern: "confirmed by Alex Sample on", flags: "g", replacement: "confirmed by the team on" },
      { pattern: ", contact \\*\\*Jo Example\\*\\*", flags: "g", replacement: "" },
      { pattern: "^\\|\\s*Employee on cards\\s*\\|.*\\n", flags: "gm", replacement: "" },
    ],
    personalNamePattern: "Alex|Sample\\b|Jo Example",
  },
  design: { proofs: [], namePattern: "Alex|\\+\\d" },
};

describe("collateral loader", () => {
  it("applies private scrub rules but keeps company facts", () => {
    const cfg = parseCollateralConfig(JSON.stringify(SAMPLE));
    const md =
      "They were confirmed by Alex Sample on 5 Dec.\n| Lead customer | **Acme Textiles**, contact **Jo Example** |\n| Employee on cards | Sam Person |\n| Customers | 1,234+ | sample teams |";
    const out = scrubPersonalNames(md, cfg.scrubRules);
    expect(out).not.toMatch(new RegExp(cfg.personalNamePattern));
    expect(out).not.toContain("Sam Person");
    expect(out).toContain("Acme Textiles");
    expect(out).toContain("| Customers | 1,234+ | sample teams |");
  });

  it("rejects a seed file without the collateral or design sections", () => {
    expect(() => parseCollateralConfig("{}")).toThrow(/collateral/);
    expect(() => parseDesignConfig("{}")).toThrow(/design/);
    expect(parseDesignConfig(JSON.stringify(SAMPLE)).namePattern.test("+91 123")).toBe(true);
  });

  it("chunks markdown by heading and titles files", () => {
    const c = chunkText("a", textToPieces("# One\nalpha\n\n# Two\nbeta"));
    expect(c.map((x) => x.section)).toEqual(["One", "Two"]);
    expect(titleFromFilename("how-each-piece-was-made.md")).toBe("How each piece was made");
  });
});
