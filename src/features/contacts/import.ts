import { randomUUID } from "node:crypto";
import type { AuthContext, Contact } from "@/contracts";
import { parseImportedList } from "./providers/imported";
import { getContactStore, type ContactStore } from "./store";

export interface ImportOutcome {
  accepted: Contact[];
  rejected: { line: number; message: string }[];
  persisted: number;
}

const key = (c: Contact) =>
  [c.fullName ?? "", c.designation, c.organization].map((x) => x.trim().toLowerCase().replace(/\s+/g, " ")).join("|");

/**
 * Parse, validate, dedupe against existing workspace contacts, then (unless dryRun) persist.
 * Accepted contacts never become "verified": a human must verify after reviewing evidence.
 */
export async function importContacts(
  ctx: AuthContext,
  csv: string,
  opts: { dryRun?: boolean; store?: ContactStore } = {},
): Promise<ImportOutcome> {
  const store = opts.store ?? (await getContactStore());
  const parsed = parseImportedList(csv);
  const rejected = [...parsed.errors];
  const existing = new Set((await store.list(ctx)).map(key));
  const accepted: Contact[] = [];
  parsed.contacts.forEach((c) => {
    const k = key(c);
    const line = Number(/^imported-(\d+)-/.exec(c.id)?.[1] ?? 0);
    if (existing.has(k)) return void rejected.push({ line, message: "duplicate of an existing imported contact" });
    existing.add(k);
    accepted.push({
      ...c,
      id: `imp-${randomUUID()}`,
      verification: c.fullName ? "needs_verification" : "role_level_only",
    });
  });
  rejected.sort((a, b) => a.line - b.line);
  if (!opts.dryRun && accepted.length) await store.insertMany(ctx, accepted);
  return { accepted, rejected, persisted: opts.dryRun ? 0 : accepted.length };
}
