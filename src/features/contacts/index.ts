import type { AuthContext, CompanyInfo, Contact, ContactProvider, RankedContact, RequestFields } from "@/contracts";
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
export { LiveProvider, LIVE_CARD_LABEL, NOT_CONFIGURED_NOTICE } from "./providers/live";
export { liveSearchConfigured } from "./providers/live-search/backends";
export { PersistedImportedProvider } from "./providers/persisted";
export { importContacts } from "./import";
export { getContactStore, setContactStore } from "./store";
export { SAMPLE_LABEL, SYNTHETIC_LABEL, SOURCE_BADGE, provenanceLabel, seedMode } from "./labels";

export interface RankResult {
  /** Honest status messages, e.g. live search not configured or failed (error class only). */
  notices: string[];
  contacts: RankedContact[];
  providerLabel: string;
  /** Requested companies with no matching candidate ("no verified results" list). */
  noResults: string[];
  /** Planned search roles per company that was looked up live (for the UI). */
  searchPlan: { company: string; roles: string[] }[];
  /** Company-level facts per searched company, from fetched sources only. */
  companies: CompanyInfo[];
}

export function defaultProviders(ctx?: AuthContext): ContactProvider[] {
  // Seeded sample and synthetic placeholder records are for fixture mode only; real deployments show live results.
  const live = new LiveProvider({ userKey: ctx?.userId });
  return process.env.AUTH_MODE === "supabase" ? [live] : [new SeededDirectoryProvider(), live];
}

export async function rankContacts(
  fields: RequestFields,
  providers?: ContactProvider[],
  opts: RankOptions & { ctx?: AuthContext } = {},
): Promise<RankResult> {
  const list: ContactProvider[] = [...(providers ?? defaultProviders(opts.ctx))];
  if (opts.ctx) list.push(new PersistedImportedProvider(opts.ctx));
  const seen = new Map<string, Contact>();
  const add = (cs: Contact[]) => {
    for (const c of cs) if (!seen.has(c.id)) seen.set(c.id, sanitizeContact(c));
  };
  const isLive = (p: ContactProvider) => p.source === "live_integration";
  for (const p of list.filter((x) => !isLive(x))) add(await p.search(fields));
  // Live lookup only for requested companies with no seeded/imported rows.
  const known = new Set(
    [...seen.values()].flatMap((c) => [companyKey(c.organization), c.brand ? companyKey(c.brand) : ""]),
  );
  const uncovered = fields.companies.filter((c) => c.name.trim() && !known.has(companyKey(c.name)));
  const notices: string[] = [];
  const searchPlan: RankResult["searchPlan"] = [];
  const companies: CompanyInfo[] = [];
  for (const p of list.filter(isLive)) {
    if (uncovered.length === 0) continue;
    add(await p.search({ ...fields, companies: uncovered }));
    notices.push(...((p as { notices?: string[] }).notices ?? []));
    companies.push(...((p as { companyInfos?: CompanyInfo[] }).companyInfos ?? []));
    searchPlan.push(...((p as { plans?: RankResult["searchPlan"] }).plans ?? []));
  }
  const providerLabel = list.map((p) => (p as { label?: string }).label ?? p.id).join(" | ");
  const contacts = rankContactList([...seen.values()], fields, opts);
  const covered = new Set(
    contacts.flatMap((r) => [companyKey(r.contact.organization), r.contact.brand ? companyKey(r.contact.brand) : ""]),
  );
  const noResults = [
    ...new Set(fields.companies.map((c) => c.name.trim()).filter((n) => n && !covered.has(companyKey(n)))),
  ];
  return { contacts, providerLabel, noResults, searchPlan, companies, notices: [...new Set(notices)] };
}

import { SEEDED_CONTACTS, SYNTHETIC_CONTACTS } from "./fixtures";
/** Server-side lookup of a directory contact by id (seeded + synthetic). */
export function findKnownContact(id: string) {
  return [...SEEDED_CONTACTS, ...SYNTHETIC_CONTACTS].find((c) => c.id === id) ?? null;
}
