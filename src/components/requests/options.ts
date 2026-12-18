import type { RequestType } from "@/contracts";

export const TYPE_OPTIONS: { value: RequestType; label: string }[] = [
  { value: "technical_partnership", label: "Partnership (technical or integration)" },
  { value: "direct_sales", label: "Direct sales of our product" },
  { value: "erp_implementation", label: "ERP implementation partner" },
  { value: "referral_advisory", label: "Referral or advisory partner" },
];

export const PRODUCT_OPTIONS = [
  "Accounts Payable",
  "Accounts Receivable",
  "Corporate Cards",
  "Expense Management",
  "Bill Pay",
  "Payments and payouts",
  "Treasury",
] as const;

export const MARKET_OPTIONS = [
  "India",
  "Singapore",
  "UAE",
  "Indonesia",
  "Malaysia",
  "Philippines",
  "Vietnam",
  "Thailand",
  "Australia",
] as const;

export const OTHER = "__other__";
