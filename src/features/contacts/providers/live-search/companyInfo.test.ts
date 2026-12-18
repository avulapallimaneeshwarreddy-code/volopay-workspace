import { describe, expect, it } from "vitest";
import { buildCompanyInfo, companyLinkedIn } from "./companyInfo";

const hit = (url: string, title: string, snippet: string) => ({ url, title, snippet });
const o = { names: ["Acme"], today: "2026-12-18" };

describe("companyInfo", () => {
  it("finds the LinkedIn company page, HQ, description and generic inbox from fetched pages", () => {
    const hits = [
      hit(
        "https://www.linkedin.com/company/acme/",
        "Acme | LinkedIn",
        "Acme builds payment infrastructure for banks across Asia. Headquarters: Mumbai, India",
      ),
      hit("https://www.acme.com/contact", "Contact Acme", "Write to partnerships@acme.com or jane@acme.com"),
    ];
    const i = buildCompanyInfo("Acme", hits, o)!;
    expect(i.linkedin?.url).toBe("https://www.linkedin.com/company/acme");
    expect(i.hq?.value).toBe("Mumbai, India");
    expect(i.description?.value).toMatch(/^Acme builds payment infrastructure/);
    expect(i.website?.url).toBe("https://acme.com");
    expect(i.contactDetails?.map((d) => d.value)).toEqual(["partnerships@acme.com"]);
  });
  it("returns nothing, and no LinkedIn link, when pages do not support it", () => {
    expect(buildCompanyInfo("Acme", [hit("https://news.com/x", "Other", "nothing")], o)).toBeUndefined();
    expect(companyLinkedIn([hit("https://linkedin.com/company/zzz", "Zzz", "")], ["Acme"])).toBeUndefined();
  });
});
