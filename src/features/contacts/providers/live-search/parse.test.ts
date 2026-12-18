import { describe, expect, it } from "vitest";
import { parseLinkedInContent, parseLinkedInTitle, parseProfileHit } from "./parse";

// Shapes observed in real Tavily responses (2026-12-18); names are invented.
describe("real Tavily profile shapes", () => {
  it("parses 'Name - Title at Company | tags' titles", () => {
    expect(parseLinkedInTitle("Asha Rao - Manager - Billing Operations at Freshworks | Process Leader")).toEqual({
      fullName: "Asha Rao",
      designation: "Manager - Billing Operations",
      company: "Freshworks",
    });
    expect(parseLinkedInTitle("Asha Rao - Digital Leader @ Infosys | Cloud | AI").company).toBe("Infosys");
  });
  it("drops titles whose last segment is a school, not the employer", () => {
    const p = parseLinkedInTitle("Asha Rao - Partnerships | Cars24, Razorpay - Some University");
    expect(p.company).toBe("Some University");
  });
  it("parses content when the title is just the URL", () => {
    const content =
      "# Asha Rao\nHeadline: Director Billing Operations at Freshworks\nCurrent role: Director Billing Operations\nSeniority: Director";
    const h = { url: "https://www.linkedin.com/in/x", title: "https://www.linkedin.com/in/x", snippet: content };
    expect(parseProfileHit(h)).toEqual({
      fullName: "Asha Rao",
      designation: "Director Billing Operations",
      company: "Freshworks",
    });
  });
  it("does not guess when the headline has no 'at Company'", () => {
    expect(
      parseLinkedInContent("# Asha Rao\nHeadline: Product & Partnerships | Ex-Amazon\nCurrent role: Head").fullName,
    ).toBeNull();
    expect(parseLinkedInContent("# Asha Rao\nFreshworks\nChennai, India").fullName).toBeNull();
    expect(parseLinkedInContent("no heading").fullName).toBeNull();
  });
});
