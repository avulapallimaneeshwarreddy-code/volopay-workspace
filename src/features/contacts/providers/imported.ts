import type { Contact, ContactProvider, RequestFields } from "@/contracts";
import { orgInfo, resolveOrg } from "../aliases";
import { isLinkedInProfileUrl, validateEvidence } from "../validate";

export const COLUMNS = ["name", "title", "company", "linkedin_url", "evidence_url", "checked_on"] as const;
export const OPTIONAL_COLUMNS = ["market", "capabilities"] as const;
export const MAX_IMPORT_ROWS = 500;

function splitList(s: string): string[] {
  return s
    .split(/[;|]/)
    .map((x) => x.trim().toLowerCase().replace(/\s+/g, "_"))
    .filter(Boolean);
}

export interface ImportResult {
  contacts: Contact[];
  errors: { line: number; message: string }[];
}

/** Minimal RFC4180-style CSV parser (quotes, escaped quotes, CRLF). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

function slug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Parse + validate imported rows. Invalid rows are reported, never silently repaired. */
export function parseImportedList(csv: string): ImportResult {
  const rows = parseCsv(csv);
  const result: ImportResult = { contacts: [], errors: [] };
  if (rows.length === 0) return result;
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const missing = COLUMNS.filter((c) => !header.includes(c));
  if (missing.length) {
    result.errors.push({ line: 1, message: `missing columns: ${missing.join(", ")}` });
    return result;
  }
  const idx = (c: string) => header.indexOf(c);
  if (rows.length - 1 > MAX_IMPORT_ROWS) {
    result.errors.push({ line: 1, message: `too many rows (max ${MAX_IMPORT_ROWS})` });
    return result;
  }
  rows.slice(1).forEach((r, n) => {
    const line = n + 2;
    const get = (c: string) => (idx(c) < 0 ? "" : (r[idx(c)] ?? "").trim());
    const name = get("name");
    const title = get("title");
    const company = get("company");
    if (!title || !company) return void result.errors.push({ line, message: "title and company are required" });
    const linkedin = get("linkedin_url");
    const evUrl = get("evidence_url");
    const checkedOn = get("checked_on");
    const evidence = evUrl
      ? [
          {
            url: evUrl,
            label: "Imported evidence",
            kind: "other" as const,
            checkedOn,
            supports: "identity" as const,
          },
        ]
      : [];
    const v = validateEvidence(linkedin || null, evidence);
    if (!v.ok) return void result.errors.push({ line, message: v.errors.join("; ") });
    if (linkedin && !isLinkedInProfileUrl(linkedin))
      return void result.errors.push({ line, message: "bad linkedin_url" });
    const canonical = resolveOrg(company);
    const info = canonical ? orgInfo(canonical) : undefined;
    result.contacts.push({
      id: `imported-${line}-${slug(name || title)}-${slug(company)}`,
      fullName: name || null,
      designation: title,
      organization: canonical ?? company,
      brand: canonical && canonical.toLowerCase() !== company.toLowerCase() ? company : undefined,
      orgRoles: info?.orgRoles ?? ["other"],
      market: get("market") || "unspecified",
      capabilities: [...new Set([...(info?.capabilities ?? []), ...splitList(get("capabilities"))])],
      linkedinUrl: linkedin || null,
      evidence,
      // An import alone never proves anything; the user must verify.
      verification: name ? "needs_verification" : "role_level_only",
      source: "imported_list",
      synthetic: false,
    });
  });
  return result;
}

export class ImportedListProvider implements ContactProvider {
  readonly id = "imported_list";
  readonly source = "imported_list" as const;
  readonly label = "Imported list (user supplied; validated, unverified)";
  readonly errors: ImportResult["errors"];
  private readonly contacts: Contact[];
  constructor(csvText: string) {
    const r = parseImportedList(csvText);
    this.contacts = r.contacts;
    this.errors = r.errors;
  }
  async search(_fields: RequestFields): Promise<Contact[]> {
    return this.contacts.map((c) => ({ ...c }));
  }
}
