import { describe, expect, it } from "vitest";
import { chunkText, textToPieces } from "./chunk";
import { PDF_COLLATERAL, PERSONAL_NAME_PATTERN, scrubPersonalNames, titleFromFilename } from "./collateral";

describe("collateral definitions", () => {
  it("scrubs personal names but keeps company facts", () => {
    const md =
      "They were confirmed by Rajith on 5 Dec.\n| Lead customer | **Sahyadri Textiles**, contact **Rahul Mehta** |\n| Employee on cards | Rahul Verma |\n| Customers | 3,000+ | finance teams run on Volopay |";
    const out = scrubPersonalNames(md);
    expect(out).not.toMatch(/Rahul|Mehta|Verma|Rajith/);
    expect(out).toContain("Sahyadri Textiles");
    expect(out).toContain("| Customers | 3,000+ | finance teams run on Volopay |");
  });

  it("chunks markdown by heading", () => {
    const c = chunkText("a", textToPieces("# One\nalpha\n\n# Two\nbeta"));
    expect(c.map((x) => x.section)).toEqual(["One", "Two"]);
  });

  it("PDF descriptions are name-free, non-empty, and only use confirmed figures", () => {
    for (const p of PDF_COLLATERAL) {
      const text = p.description.map((d) => d.text).join(" ");
      expect(text.length).toBeGreaterThan(200);
      expect(text).not.toMatch(PERSONAL_NAME_PATTERN);
      expect(text).not.toMatch(/visiting card/i);
    }
    expect(titleFromFilename("how-each-piece-was-made.md")).toBe("How each piece was made");
  });
});
