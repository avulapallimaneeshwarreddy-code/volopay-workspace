import { describe, expect, it } from "vitest";
import { extractRequest } from "@/components/lib/extract";
import { searchPlan } from "./searchPlan";

describe("searchPlan", () => {
  it("summarises partnership for AR at KPMG", () => {
    const p = searchPlan({
      requestType: "technical_partnership",
      product: "Accounts Receivable",
      companies: [{ name: "KPMG" }],
    });
    expect(p.summary).toBe(
      "Partnership for Accounts Receivable at KPMG: alliances and partnerships leads, finance transformation and AR practice leads",
    );
  });
  it("handles no product or companies and free-text product", () => {
    expect(searchPlan({ requestType: "direct_sales", product: "", companies: [] }).summary).toMatch(/^Direct sales: /);
    expect(searchPlan({ requestType: "erp_implementation", product: "Foo", companies: [] }).roles).toContain(
      "Foo product and practice leads",
    );
  });
});

describe("extractRequest", () => {
  it("reads a KPMG partnership for account receivables", () => {
    const f = extractRequest("I want a KPMG partnership for account receivables");
    expect(f.companies).toEqual([{ name: "KPMG" }]);
    expect(f.product).toBe("Accounts Receivable");
    expect(f.requestType).toBe("technical_partnership");
  });
  it("finds capitalised names after prepositions and maps products", () => {
    const f = extractRequest("Referral advisory with Deloitte India for payables");
    expect(f.companies.map((c) => c.name)).toEqual(["Deloitte"]);
    expect(f.product).toBe("Accounts Payable");
    expect(f.requestType).toBe("referral_advisory");
    expect(f.market).toBe("India");
  });
  it("keeps the AP Cards example", () => {
    const f = extractRequest(
      "We need a commercial card network route in India for AP > Cards because x. Looking at NPCI RuPay, Visa and Mastercard.",
    );
    expect(f.product).toBe("AP > Cards");
    expect(f.companies.map((c) => c.name)).toEqual(["NPCI", "RuPay", "Visa", "Mastercard"]);
  });
});
