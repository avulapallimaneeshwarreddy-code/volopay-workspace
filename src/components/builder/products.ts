import type { Asset } from "@/contracts";

/** Product pickers and the words that tie a library file to them (matched on title, product and tags). */
export const PRODUCTS: Record<string, string[]> = {
  AP: ["ap", "accounts payable", "bill pay", "bills", "payables"],
  AR: ["ar", "accounts receivable", "receivable", "receivables", "collections", "cash application"],
  Cards: ["card", "cards"],
  Expenses: ["expense", "expenses", "reimbursement", "reimbursements"],
  Payments: ["payment", "payments", "payout", "payouts", "cross-border"],
  Travel: ["travel"],
  Integrations: ["integration", "integrations", "erp", "accounting"],
};

const words = (s: string) => s.toLowerCase().match(/[a-z][a-z-]*/g) ?? [];

export function matchesProduct(a: Pick<Asset, "title" | "product" | "tags">, product: string): boolean {
  const terms = PRODUCTS[product];
  if (!terms) return false;
  const text = ` ${words(`${a.title} ${a.product ?? ""} ${a.tags.join(" ")}`).join(" ")} `;
  return terms.some((t) => text.includes(` ${t} `));
}

/** Files auto-selected for a product: live, non-archived assets whose title/product/tags match. */
export function autoSelect<T extends Pick<Asset, "title" | "product" | "tags" | "publishState">>(
  assets: T[],
  product: string,
): T[] {
  return assets.filter((a) => a.publishState !== "archived" && matchesProduct(a, product));
}
