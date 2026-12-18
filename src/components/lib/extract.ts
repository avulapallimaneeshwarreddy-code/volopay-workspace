import type { Objective, RequestFields, RequestType } from "@/contracts";

const KNOWN_COMPANIES = ["NPCI", "RuPay", "Visa", "Mastercard", "Amex", "Razorpay", "Pine Labs", "Juspay", "Marqeta"];
const MARKETS = [
  "India",
  "Singapore",
  "UAE",
  "Indonesia",
  "Malaysia",
  "Philippines",
  "Vietnam",
  "Thailand",
  "Australia",
];

function detectType(t: string): RequestType {
  if (/erp|netsuite|sap|implementation/i.test(t)) return "erp_implementation";
  if (/referral|advis/i.test(t)) return "referral_advisory";
  if (/partner|integration|api|sandbox|network/i.test(t)) return "technical_partnership";
  return "direct_sales";
}

function detectObjective(t: string): Objective | undefined {
  if (/network route|card network/i.test(t)) return "network_route";
  if (/sandbox|issuing apis?/i.test(t)) return "issuing_apis_sandbox";
  if (/network|rupay|visa|mastercard|commercial card/i.test(t)) return "network_route";
  return undefined;
}

/** Deterministic, offline extractor. Users always review and edit the result. */
export function extractRequest(text: string): RequestFields {
  const t = text.trim();
  const market = MARKETS.find((m) => new RegExp(`\\b${m}\\b`, "i").test(t)) ?? "India";
  const companies = KNOWN_COMPANIES.filter((c) => new RegExp(`\\b${c}\\b`, "i").test(t)).map((name) => ({ name }));
  const productMatch = /\b(AP\s*(?:>|→|-)\s*Cards?|AP\s+Cards?|Corporate Cards?|Expense|Bill Pay)\b/i.exec(t);
  const product = productMatch
    ? productMatch[1].replace(/\s*(?:→|-)\s*/, " > ").replace(/^AP Cards?$/i, "AP > Cards")
    : "";
  const whyMatch = /\b(?:because|so that|so we can|to enable|why[:\s])\s*([^.]+)/i.exec(t);
  const first = t.split(/[.\n]/)[0]?.trim() ?? "";
  return {
    need: first || t,
    why: whyMatch ? whyMatch[1].trim() : "",
    market,
    product,
    capability: /commercial card/i.test(t) ? "commercial_cards" : "",
    requestType: detectType(t),
    objective: detectObjective(t),
    companies,
    desiredNextStep: "",
  };
}

export const AP_CARDS_EXAMPLE =
  "We need a commercial card network route in India for AP > Cards because our customers want to pay suppliers by card. Looking at NPCI RuPay, Visa and Mastercard.";
