import type { AuthContext, Contact, ContactProvider, RankedContact, RequestFields } from "@/contracts";
import { rankContactList, type RankOptions } from "./rank";
import { LiveProvider } from "./providers/live";
import { SeededDirectoryProvider } from "./providers/seeded";
import { PersistedImportedProvider } from "./providers/persisted";
import { companyKey } from "./aliases";
import { sanitizeContact } from "./validate";

export { rankContactList, STALE_DAYS } from "./rank";
export { resolveOrg } from "./aliases";
export { validateEvidence, validateContact } from "./validate";
export { SeededDirectoryProvider } from "./providers/seeded";
export { ImportedListProvider, parseImportedList } from "./providers/imported";
export { LiveProvider } from "./providers/live";
export { PersistedImportedProvider } from "./providers/persisted";
export { importContacts } from "./import";
export { getContactStore, setContactStore } from "./store";
export { SAMPLE_LABEL, SYNTHETIC_LABEL, SOURCE_BADGE, provenanceLabel, seedMode } from "./labels";

export interface RankResult {
  contacts: RankedContact[];
  providerLabel: string;
  /** Requested companies with no matching candidate ("no verified results" list). */
  noResults: string[];
}

export function defaultProviders(): ContactProvider[] {
  return [new SeededDirectoryProvider(), new LiveProvider()];
}

export async function rankContacts(
  fields: RequestFields,
  providers?: ContactProvider[],
  opts: RankOptions & { ctx?: AuthContext } = {},
): Promise<RankResult> {
  const list: ContactProvider[] = [...(providers ?? defaultProviders())];
  if (opts.ctx) list.push(new PersistedImportedProvider(opts.ctx));
  const seen = new Map<string, Contact>();
  for (const p of list) {
    for (const c of await p.search(fields)) if (!seen.has(c.id)) seen.set(c.id, sanitizeContact(c));
  }
  const providerLabel = list.map((p) => (p as { label?: string }).label ?? p.id).join(" | ");
  const contacts = rankContactList([...seen.values()], fields, opts);
  const covered = new Set(
    contacts.flatMap((r) => [companyKey(r.contact.organization), r.contact.brand ? companyKey(r.contact.brand) : ""]),
  );
  const noResults = [
    ...new Set(fields.companies.map((c) => c.name.trim()).filter((n) => n && !covered.has(companyKey(n)))),
  ];
  return { contacts, providerLabel, noResults };
}

import { SEEDED_CONTACTS, SYNTHETIC_CONTACTS } from "./fixtures";
/** Server-side lookup of a directory contact by id (seeded + synthetic). */
export function findKnownContact(id: string) {
  return [...SEEDED_CONTACTS, ...SYNTHETIC_CONTACTS].find((c) => c.id === id) ?? null;
}
