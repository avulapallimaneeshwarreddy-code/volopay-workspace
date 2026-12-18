import type { RequestFields, RequestType } from "@/contracts";

const TYPE_LABEL: Record<RequestType, string> = {
  technical_partnership: "Partnership",
  direct_sales: "Direct sales",
  erp_implementation: "ERP implementation partnership",
  referral_advisory: "Referral or advisory partnership",
};

const TYPE_ROLES: Record<RequestType, string[]> = {
  technical_partnership: ["alliances and partnerships leads"],
  direct_sales: ["heads of the buying function", "finance and procurement leaders"],
  erp_implementation: ["ERP alliances leads", "implementation practice leads"],
  referral_advisory: ["partnerships and alliances leads", "advisory practice leads"],
};

const PRODUCT_ROLES: Record<string, string> = {
  "Accounts Receivable": "finance transformation and AR practice leads",
  "Accounts Payable": "finance transformation and AP practice leads",
  "Corporate Cards": "card and payments product leads",
  "Expense Management": "spend management and finance operations leads",
  "Bill Pay": "payables and vendor payments leads",
  "Payments and payouts": "payments and payouts product leads",
  Treasury: "treasury and cash management leads",
};

export interface SearchPlan {
  summary: string;
  roles: string[];
}

/** Static, display-only mapping from request type and product to the roles we will search. */
export function searchPlan(f: Pick<RequestFields, "requestType" | "product" | "companies">): SearchPlan {
  const roles = [...TYPE_ROLES[f.requestType]];
  const product = f.product.trim();
  const productRole = PRODUCT_ROLES[product] ?? (product ? `${product} product and practice leads` : "");
  if (productRole) roles.push(productRole);
  const names = f.companies.map((c) => c.name).filter(Boolean);
  const at = names.length ? ` at ${names.join(", ")}` : "";
  const forProduct = product ? ` for ${product}` : "";
  return { roles, summary: `${TYPE_LABEL[f.requestType]}${forProduct}${at}: ${roles.join(", ")}` };
}
