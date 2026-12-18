import type { Contact, ContactProvider, RankedContact, RequestFields } from "@/contracts";
import { rankContactList, type RankOptions } from "./rank";
import { LiveProvider } from "./providers/live";
import { SeededDirectoryProvider } from "./providers/seeded";
import { sanitizeContact } from "./validate";

export { rankContactList, STALE_DAYS } from "./rank";
export { resolveOrg } from "./aliases";
export { validateEvidence, validateContact } from "./validate";
export { SeededDirectoryProvider } from "./providers/seeded";
export { ImportedListProvider, parseImportedList } from "./providers/imported";
export { LiveProvider } from "./providers/live";

export function defaultProviders(): ContactProvider[] {
  return [new SeededDirectoryProvider(), new LiveProvider()];
}

export async function rankContacts(
  fields: RequestFields,
  providers: ContactProvider[] = defaultProviders(),
  opts: RankOptions = {},
): Promise<{ contacts: RankedContact[]; providerLabel: string }> {
  const seen = new Map<string, Contact>();
  for (const p of providers) {
    for (const c of await p.search(fields)) if (!seen.has(c.id)) seen.set(c.id, sanitizeContact(c));
  }
  const providerLabel = providers.map((p) => (p as { label?: string }).label ?? p.id).join(" | ");
  return { contacts: rankContactList([...seen.values()], fields, opts), providerLabel };
}

import { SEEDED_CONTACTS, SYNTHETIC_CONTACTS } from "./fixtures";
/** Server-side lookup of a directory contact by id (seeded + synthetic). */
export function findKnownContact(id: string) {
  return [...SEEDED_CONTACTS, ...SYNTHETIC_CONTACTS].find((c) => c.id === id) ?? null;
}
