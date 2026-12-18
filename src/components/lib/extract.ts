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

// Capitalised words that are never company names.
const NOT_COMPANY = new Set(
  [
    "i",
    "we",
    "our",
    "my",
    "the",
    "a",
    "an",
    "us",
    "volopay",
    "ap",
    "ar",
    "api",
    "apis",
    "erp",
    "ai",
    "sme",
    "smes",
    "accounts",
    "account",
    "cards",
    "card",
    "expense",
    "expenses",
    "bill",
    "payments",
    "treasury",
    "corporate",
    "commercial",
    "q1",
    "q2",
    "q3",
    "q4",
    "need",
    "want",
    "looking",
    "partnership",
    "partner",
    "sales",
    "customers",
  ].concat(MARKETS.map((m) => m.toLowerCase())),
);

function cleanName(raw: string): string {
  const words = raw.split(/\s+/).filter(Boolean);
  while (words.length && NOT_COMPANY.has(words[0].toLowerCase().replace(/[^\w]/g, ""))) words.shift();
  while (words.length && NOT_COMPANY.has(words[words.length - 1].toLowerCase().replace(/[^\w]/g, ""))) words.pop();
  return words.join(" ").replace(/[.,;:]+$/, "");
}

/** Known names plus any capitalised name after at/with/from/for or before "partnership". */
export function extractCompanies(t: string): { name: string }[] {
  const found: string[] = KNOWN_COMPANIES.filter((c) => new RegExp(`\\b${c}\\b`, "i").test(t));
  const add = (raw: string) => {
    const n = cleanName(raw);
    if (KNOWN_COMPANIES.some((k) => n.toLowerCase().includes(k.toLowerCase()))) return;
    if (n.length > 1 && !found.some((f) => f.toLowerCase() === n.toLowerCase())) found.push(n);
  };
  const cap = "[A-Z][\\w&.-]*";
  for (const m of t.matchAll(new RegExp(`\\b(?:at|with|from|for|via|through)\\s+(${cap}(?:\\s+${cap})*)`, "g")))
    add(m[1]);
  for (const m of t.matchAll(
    new RegExp(`\\b(${cap}(?:\\s+${cap})*)\\s+(?:partnership|partner|alliance|integration)\\b`, "g"),
  ))
    add(m[1]);
  return found.map((name) => ({ name }));
}

const PRODUCT_RULES: [RegExp, string][] = [
  [/\b(?:receivables?|AR)\b/i, "Accounts Receivable"],
  [/\b(?:payables?)\b/i, "Accounts Payable"],
  [/\bAP\b(?!\s*(?:>|→|-)?\s*cards?)/i, "Accounts Payable"],
  [/\b(?:corporate|commercial|virtual)?\s*cards?\b/i, "Corporate Cards"],
  [/\bexpenses?\b/i, "Expense Management"],
  [/\bbill\s*pay\b/i, "Bill Pay"],
  [/\b(?:payouts?|payments?)\b/i, "Payments and payouts"],
  [/\btreasury\b/i, "Treasury"],
];

export function detectProduct(t: string): string {
  const apCards = /\bAP\s*(?:>|→|-)?\s*Cards?\b/i.test(t);
  if (apCards) return "AP > Cards";
  return PRODUCT_RULES.find(([re]) => re.test(t))?.[1] ?? "";
}

function detectType(t: string): RequestType {
  if (/\b(?:erp|netsuite|sap|implementation)\b/i.test(t)) return "erp_implementation";
  if (/referral|advis/i.test(t)) return "referral_advisory";
  if (/partner|integration|\bapis?\b|sandbox|network|alliance/i.test(t)) return "technical_partnership";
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
  const companies = extractCompanies(t);
  const product = detectProduct(t);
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
