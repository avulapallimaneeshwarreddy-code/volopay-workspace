import { FOLDER_MIME, type DriveItem } from "./types";

/**
 * Which Drive files may enter the library. Only partnership and product collateral is imported;
 * anything that looks like hiring, meetings, performance or other people data is skipped, and a
 * deny match anywhere in the path wins over an allow match.
 */
const DENY =
  /\b(hiring|recruit\w*|candidates?|interviews?|meetings?|minutes|1[:-]1|one[- ]on[- ]one|performance|appraisals?|reviews? cycle|salar(y|ies)|payroll|compensation|offer letters?|board|hr|people ops|personal|confidential|legal)\b/i;
const ALLOW: [RegExp, "partnerships" | "product"][] = [
  [/\bpartner(ship)?s?\b/i, "partnerships"],
  [/\bproducts?\b/i, "product"],
];

const GOOGLE_EXPORTABLE = new Set(["application/vnd.google-apps.document", "application/vnd.google-apps.presentation"]);
const SUPPORTED_EXT = /\.(pdf|docx|md|txt)$/i;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

export type Decision = { library: "product" | "partnerships" } | { skip: string };

export function classifyPath(segments: string[]): Decision {
  const denied = segments.find((s) => DENY.test(s));
  if (denied) return { skip: `excluded folder or name ("${denied}")` };
  // The deepest matching folder decides, so Product/Partner kits lands in partnerships.
  for (const seg of [...segments].reverse()) for (const [re, library] of ALLOW) if (re.test(seg)) return { library };
  return { skip: "outside partnership and product folders" };
}

export function fileSupport(item: DriveItem): string | null {
  if (item.mimeType === FOLDER_MIME) return "folder";
  if (item.mimeType.startsWith("application/vnd.google-apps.") && !GOOGLE_EXPORTABLE.has(item.mimeType))
    return "Google file type that cannot be exported as text";
  if (!item.mimeType.startsWith("application/vnd.google-apps.") && !SUPPORTED_EXT.test(item.name))
    return "unsupported file type (pdf, docx, md, txt and Google Docs/Slides only)";
  if (item.size !== undefined && item.size > MAX_FILE_BYTES) return "larger than 10 MB";
  return null;
}

export const isGoogleDoc = (item: DriveItem) => GOOGLE_EXPORTABLE.has(item.mimeType);
