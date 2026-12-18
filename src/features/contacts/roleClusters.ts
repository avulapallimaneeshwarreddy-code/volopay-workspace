import type { RequestType } from "@/contracts";

/** A role cluster: designation terms (natural phrases) with relevance weights 0..1. */
export interface RoleCluster {
  id: string;
  /** Human label shown in the search plan. */
  label: string;
  kind: "lead" | "technical" | "executive_sponsor";
  terms: Record<string, number>;
}

export type Product = "ap" | "ar" | "cards" | "expense" | "payments" | "treasury";

export const CLUSTERS: Record<string, RoleCluster> = {
  exec: {
    id: "exec",
    label: "CFO, finance heads and controllers",
    kind: "executive_sponsor",
    terms: {
      cfo: 1,
      "chief financial officer": 1,
      "vp finance": 0.9,
      "vice president finance": 0.9,
      "head of finance": 0.9,
      "finance head": 0.85,
      "finance director": 0.85,
      "director finance": 0.85,
      "financial controller": 0.85,
      controller: 0.8,
      treasurer: 0.8,
      "group finance": 0.7,
    },
  },
  partnerships: {
    id: "partnerships",
    label: "Alliances, ecosystem and partnerships leads",
    kind: "lead",
    terms: {
      "technology alliances": 1,
      "strategic partnerships": 1,
      alliances: 1,
      partnerships: 1,
      ecosystem: 0.9,
      channel: 0.6,
      "business development": 0.5,
    },
  },
  advisory: {
    id: "advisory",
    label: "Finance transformation and CFO advisory practice leads",
    kind: "lead",
    terms: {
      "finance transformation": 1,
      "cfo advisory": 1,
      "cfo services": 0.9,
      "finance consulting": 0.9,
      "finance operations": 0.85,
      "digital finance": 0.8,
      "business consulting": 0.5,
      "technology consulting": 0.5,
    },
  },
  erp: {
    id: "erp",
    label: "ERP and enterprise applications practice leads",
    kind: "lead",
    terms: {
      erp: 1,
      sap: 0.9,
      oracle: 0.9,
      netsuite: 0.9,
      "microsoft dynamics": 0.9,
      "enterprise applications": 0.8,
    },
  },
  technical: {
    id: "technical",
    label: "Product, platform and integration leads",
    kind: "technical",
    terms: {
      "technology partnerships": 1,
      "head of product": 1,
      "vp product": 1,
      "director product": 0.9,
      api: 0.9,
      integration: 0.9,
      integrations: 0.9,
      "embedded finance": 0.9,
      "open banking": 0.8,
      platform: 0.8,
      cto: 0.8,
      "product manager": 0.6,
      product: 0.5,
    },
  },
  payments_tech: {
    id: "payments_tech",
    label: "Payments and cards business leads",
    kind: "lead",
    terms: {
      "commercial cards": 1,
      "corporate cards": 1,
      "head of payments": 1,
      issuing: 0.9,
      payments: 0.8,
      cards: 0.8,
    },
  },
  general_ops: {
    id: "general_ops",
    label: "Finance operations leads",
    kind: "lead",
    terms: { "finance operations": 0.8, "shared services": 0.7, "head of finance": 0.8, procurement: 0.5 },
  },
};

/** Finance-operations clusters by Volopay product, plus product-specific advisory terms. */
export const PRODUCT_OPS: Record<Product, RoleCluster> = {
  ap: {
    id: "ops_ap",
    label: "Accounts payable, procure-to-pay and shared services leads",
    kind: "lead",
    terms: {
      "accounts payable": 1,
      "procure to pay": 1,
      p2p: 0.9,
      payables: 0.9,
      "shared services": 0.85,
      "finance operations": 0.7,
      procurement: 0.6,
    },
  },
  ar: {
    id: "ops_ar",
    label: "Accounts receivable and order-to-cash leads",
    kind: "lead",
    terms: {
      "accounts receivable": 1,
      "order to cash": 1,
      o2c: 0.9,
      receivables: 0.9,
      collections: 0.7,
      "finance operations": 0.7,
      billing: 0.5,
    },
  },
  cards: {
    id: "ops_cards",
    label: "Corporate cards and spend management leads",
    kind: "lead",
    terms: {
      "corporate cards": 1,
      "commercial cards": 1,
      "spend management": 0.9,
      cards: 0.7,
      "finance operations": 0.6,
      procurement: 0.5,
    },
  },
  expense: {
    id: "ops_expense",
    label: "Expense and spend management leads",
    kind: "lead",
    terms: {
      "expense management": 1,
      "spend management": 0.9,
      "employee expenses": 0.8,
      "travel expense": 0.8,
      "finance operations": 0.7,
    },
  },
  payments: {
    id: "ops_payments",
    label: "Payments and cash management leads",
    kind: "lead",
    terms: {
      "head of payments": 1,
      "payment operations": 0.8,
      payments: 0.8,
      "cash management": 0.8,
      "treasury operations": 0.8,
      "transaction banking": 0.6,
    },
  },
  treasury: {
    id: "ops_treasury",
    label: "Treasury and working capital leads",
    kind: "lead",
    terms: { treasury: 1, treasurer: 1, "cash management": 0.9, "working capital": 0.8, liquidity: 0.7 },
  },
};

export const ADVISORY_EXTRA: Record<Product, Record<string, number>> = {
  ap: { "procure to pay": 0.9, "accounts payable": 0.9, "source to pay": 0.8 },
  ar: { "order to cash": 1, "accounts receivable": 0.9, receivables: 0.8 },
  cards: { "spend management": 0.8, "procurement transformation": 0.7 },
  expense: { "spend management": 0.8, "expense management": 0.8 },
  payments: { "payments transformation": 0.8, "payments advisory": 0.8 },
  treasury: { "treasury transformation": 0.9, "treasury advisory": 0.9 },
};

export const PRODUCT_PATTERNS: [Product, RegExp][] = [
  ["ap", /accounts? payable|\bap\b|payables|procure|bill pay/i],
  ["ar", /accounts? receivable|\bar\b|receivables|order[- ]to[- ]cash|collections|invoicing/i],
  ["cards", /corporate cards?|commercial cards?|\bcards?\b|spend management/i],
  ["expense", /expense/i],
  ["payments", /payments?|payouts?/i],
  ["treasury", /treasury|cash management|working capital/i],
];

/** Cluster ids (with weight multipliers) per request type; "ops" expands to the product clusters. */
export const TYPE_PLAN: Record<RequestType, [string, number][]> = {
  direct_sales: [
    ["exec", 1],
    ["ops", 0.95],
  ],
  referral_advisory: [
    ["partnerships", 1],
    ["advisory", 0.95],
    ["erp", 0.5],
  ],
  erp_implementation: [
    ["erp", 1],
    ["partnerships", 0.85],
    ["advisory", 0.7],
  ],
  // Who to approach about a partnership: alliances first, then finance-transformation and product practice leads.
  technical_partnership: [
    ["partnerships", 1],
    ["advisory", 0.9],
    ["ops", 0.85],
    ["technical", 0.55],
    ["payments_tech", 0.4],
  ],
};

export const NEGATIVES = [
  "intern",
  "interns",
  "internship",
  "trainee",
  "student",
  "recruiter",
  "recruitment",
  "talent acquisition",
  "human resources",
  "hr",
  "hrbp",
  "admin assistant",
  "administrative assistant",
  "executive assistant",
  "receptionist",
  "fresher",
  "campus",
  "graduate",
  "apprentice",
  "developer",
  "programmer",
  "mainframe",
  "tester",
  "qa engineer",
  "support engineer",
];
export const SDR_NEGATIVES = ["sales development", "sdr", "bdr", "business development representative"];
export const ENGINEER_NEGATIVES = ["software engineer", "software developer"];
