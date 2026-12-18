import { describe, expect, it } from "vitest";
import { companyWebsite, publicDetailsFor } from "./publicInfo";

const hit = (url: string, title: string, snippet: string) => ({ url, title, snippet });

describe("publicDetailsFor", () => {
  it("takes email/phone verbatim from a page that names the person, with its source", () => {
    const h = hit(
      "https://acme.com/team",
      "Priya Rao - Head of Partnerships",
      "Priya Rao: priya.rao@acme.com, +91 98765 43210",
    );
    const d = publicDetailsFor("Priya Rao", [h]);
    expect(d.map((x) => x.value)).toEqual(["priya.rao@acme.com", "+91 98765 43210"]);
    expect(d.every((x) => x.sourceUrl === h.url)).toBe(true);
  });
  it("ignores pages that do not name the person, LinkedIn and free-mail addresses", () => {
    expect(publicDetailsFor("Priya Rao", [hit("https://acme.com", "Contact", "sales@acme.com")])).toEqual([]);
    expect(publicDetailsFor("Priya Rao", [hit("https://linkedin.com/in/x", "Priya Rao", "a@b.com")])).toEqual([]);
    expect(publicDetailsFor("Priya Rao", [hit("https://x.com/p", "Priya Rao", "priya@gmail.com")])).toEqual([]);
  });
});

describe("companyWebsite", () => {
  it("uses the typed domain, else a fetched page host matching the company", () => {
    expect(companyWebsite([], { domain: "acme.com", nameKeys: [] })?.url).toBe("https://acme.com");
    const w = companyWebsite([hit("https://www.acme.com/about/team", "t", "s")], { nameKeys: ["acme"] });
    expect(w).toEqual({ url: "https://acme.com", sourceUrl: "https://www.acme.com/about/team" });
  });
  it("never guesses when no page matches", () => {
    expect(companyWebsite([hit("https://news.com/a", "t", "s")], { nameKeys: ["acme"] })).toBeUndefined();
  });
  it("does not skip wix/box/dropbox-style hosts", () => {
    const w = companyWebsite([hit("https://www.boxxy.com/a", "t", "s")], { nameKeys: ["boxxy"] });
    expect(w?.url).toBe("https://boxxy.com");
    expect(companyWebsite([hit("https://x.com/acme", "t", "s")], { nameKeys: ["x"] })).toBeUndefined();
  });
});

describe("publicDetailsFor proximity and phones", () => {
  it("does not give a person someone else's email from a multi-person page", () => {
    const filler = " ".repeat(300);
    const h = hit(
      "https://acme.com/team",
      "Team",
      `Priya Rao, Head of Partnerships.${filler}Ravi Kumar: ravi@acme.com`,
    );
    expect(publicDetailsFor("Priya Rao", [h])).toEqual([]);
    expect(publicDetailsFor("Ravi Kumar", [h]).map((d) => d.value)).toEqual(["ravi@acme.com"]);
  });
  it("ignores dates and bare digit groups as phones", () => {
    const h = hit(
      "https://acme.com/n",
      "Priya Rao",
      "Priya Rao spoke on 2026 12 18 and 2026-12-18, ref 1234 5678 9012",
    );
    expect(publicDetailsFor("Priya Rao", [h])).toEqual([]);
  });
  it("accepts a phone with context", () => {
    const h = hit("https://acme.com/n", "Priya Rao", "Priya Rao, phone: 022 4567 8901");
    expect(publicDetailsFor("Priya Rao", [h]).map((d) => d.kind)).toEqual(["phone"]);
  });
});
