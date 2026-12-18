import type { Chunk } from "@/features/knowledge/types";
import { chunkText, textToPieces } from "@/features/knowledge/chunk";
import { extractChunks } from "@/features/knowledge/extract";
import { accessToken, readServiceAccount } from "./auth";
import { classifyPath } from "./policy";
import { FOLDER_MIME } from "./types";

const API = "https://www.googleapis.com/drive/v3";
const SHARED = "supportsAllDrives=true&includeItemsFromAllDrives=true";
const TEXT_EXPORT: Record<string, string> = {
  "application/vnd.google-apps.document": "text/plain",
  "application/vnd.google-apps.presentation": "text/plain",
  "application/vnd.google-apps.spreadsheet": "text/csv",
};
const FILE_EXT = /\.(txt|md|csv|pdf|docx)$/i;
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_DEPTH = 8;

/** A Drive file that matched a question, with plain text ready to rank. Never persisted. */
export interface LiveDriveFile {
  id: string;
  name: string;
  path: string;
  url: string;
  chunks: Chunk[];
}

export interface LiveDriveConfig {
  rootId: string;
  /** Impersonate the asking user so Drive applies their own permissions (needs domain-wide delegation). */
  asUser: boolean;
}

export function liveDriveConfig(env: Record<string, string | undefined> = process.env): LiveDriveConfig | null {
  if (env.AUTH_MODE === "fixture" || !readServiceAccount(env)) return null;
  const rootId = env.GOOGLE_DRIVE_ROOT_ID?.trim();
  if (!rootId) return null;
  return { rootId, asUser: env.GOOGLE_DRIVE_IMPERSONATE === "1" };
}

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/'/g, "\\'");

/**
 * Searches the Shared Drive's file contents for the question's key words and returns the text of
 * the few best-matching files. Files under Hiring, Team Performance, Team Meetings (and the other
 * folders the import policy excludes) are dropped by walking each hit's parent chain.
 */
export async function searchDrive(
  cfg: LiveDriveConfig,
  userEmail: string,
  keywords: string[],
  limit = 4,
  env: Record<string, string | undefined> = process.env,
): Promise<LiveDriveFile[]> {
  const sa = readServiceAccount(env);
  if (!sa || !keywords.length) return [];
  const token = await accessToken(sa, cfg.asUser ? userEmail : undefined);
  const get = async (url: string) => {
    const res = await fetch(url, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`Drive returned ${res.status}`);
    return res;
  };
  const terms = keywords.slice(0, 5).map((k) => `fullText contains '${esc(k)}'`);
  const q = encodeURIComponent(`(${terms.join(" or ")}) and trashed = false and mimeType != '${FOLDER_MIME}'`);
  const fields = encodeURIComponent("files(id,name,mimeType,size,parents,webViewLink)");
  const listing = (await (
    await get(
      `${API}/files?q=${q}&fields=${fields}&pageSize=25&corpora=drive&driveId=${encodeURIComponent(cfg.rootId)}&${SHARED}`,
    )
  ).json()) as {
    files?: { id: string; name: string; mimeType: string; size?: string; parents?: string[]; webViewLink?: string }[];
  };

  const folders = new Map<string, { name: string; parent?: string }>();
  const pathOf = async (parent: string | undefined): Promise<string[]> => {
    const names: string[] = [];
    for (let d = 0; parent && parent !== cfg.rootId && d < MAX_DEPTH; d++) {
      let f = folders.get(parent);
      if (!f) {
        const j = (await (
          await get(`${API}/files/${encodeURIComponent(parent)}?fields=name,parents&supportsAllDrives=true`)
        ).json()) as { name: string; parents?: string[] };
        f = { name: j.name, parent: j.parents?.[0] };
        folders.set(parent, f);
      }
      names.unshift(f.name);
      parent = f.parent;
    }
    return names;
  };

  const out: LiveDriveFile[] = [];
  for (const f of listing.files ?? []) {
    if (out.length >= limit) break;
    const exportAs = TEXT_EXPORT[f.mimeType];
    const readable = exportAs || FILE_EXT.test(f.name);
    if (!readable || (f.size && Number(f.size) > MAX_BYTES)) continue;
    const dirs = await pathOf(f.parents?.[0]).catch(() => null);
    // Unknown ancestry is treated as excluded: never guess that a file is outside a private folder.
    if (!dirs || "skip" in classifyDenyOnly([...dirs, f.name])) continue;
    try {
      const chunks = await fetchChunks(get, f.id, f.name, exportAs);
      out.push({
        id: f.id,
        name: f.name,
        path: dirs.join(" / "),
        url: f.webViewLink ?? `https://drive.google.com/file/d/${f.id}/view`,
        chunks,
      });
    } catch {
      /* unreadable for this user: skip it */
    }
  }
  return out;
}

/** Only the exclusion half of the import policy (reading is broader than importing). */
function classifyDenyOnly(segments: string[]): { skip: string } | { ok: true } {
  const d = classifyPath(segments);
  return "skip" in d && d.skip.startsWith("excluded") ? d : { ok: true };
}

type Getter = (url: string) => Promise<Response>;

async function fetchChunks(get: Getter, id: string, name: string, exportAs?: string): Promise<Chunk[]> {
  const enc = encodeURIComponent(id);
  if (exportAs) {
    const res = await get(`${API}/files/${enc}/export?mimeType=${encodeURIComponent(exportAs)}`);
    return chunkText(id, textToPieces((await res.text()).slice(0, MAX_BYTES)));
  }
  const res = await get(`${API}/files/${enc}?alt=media&supportsAllDrives=true`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  return extractChunks(id, name, bytes);
}

const EXPORT_BY_TYPE: Record<string, string> = {
  gdoc: "text/plain",
  gslides: "text/plain",
  gsheet: "text/csv",
};

/** Text chunks of one known Drive file (an imported library asset), read as the asker or the service account. */
export async function readDriveChunks(
  cfg: LiveDriveConfig,
  userEmail: string,
  file: { id: string; title: string; fileType: string },
  env: Record<string, string | undefined> = process.env,
): Promise<Chunk[]> {
  const sa = readServiceAccount(env);
  if (!sa) return [];
  const token = await accessToken(sa, cfg.asUser ? userEmail : undefined);
  const get: Getter = async (url) => {
    const res = await fetch(url, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`Drive returned ${res.status}`);
    return res;
  };
  const exportAs = EXPORT_BY_TYPE[file.fileType];
  const ext = exportAs || /\.(pdf|docx|txt|md)$/i.test(file.title) ? "" : `.${file.fileType}`;
  return fetchChunks(get, file.id, `${file.title}${ext}`, exportAs);
}
