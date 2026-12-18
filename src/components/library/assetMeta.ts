import type { Asset } from "@/contracts";

const IMAGE = /^(png|jpe?g|webp|gif|svg)$/i;
const NOTE = "note:";

export const isImage = (a: Pick<Asset, "fileType">) => IMAGE.test(a.fileType);

/** Drive link for files imported from the Shared Drive (tag `drive:<id>`). */
export function driveUrl(a: Pick<Asset, "tags">): string | null {
  const t = a.tags.find((x) => x.startsWith("drive:"));
  return t ? `https://drive.google.com/open?id=${encodeURIComponent(t.slice(6))}` : null;
}

/** Short description stored as a `note:` tag (assets have no description field). */
export const noteOf = (a: Pick<Asset, "tags">) => a.tags.find((t) => t.startsWith(NOTE))?.slice(NOTE.length) ?? "";
export const noteTag = (text: string) =>
  text.trim()
    ? `${NOTE}${text
        .trim()
        .replace(/[,\n]+/g, " ")
        .slice(0, 160)}`
    : "";

/** Tags worth showing to people. */
export const visibleTags = (a: Pick<Asset, "tags">) =>
  a.tags.filter((t) => !t.startsWith(NOTE) && !t.startsWith("drive:") && !t.startsWith("drive-rev:"));

const GROUPS: [string, RegExp][] = [
  ["PDF", /^pdf$/i],
  ["Docs", /^(gdoc|docx?|md|txt)$/i],
  ["Sheets", /^(gsheet|xlsx?|csv)$/i],
  ["Slides", /^(gslides|pptx?)$/i],
  ["Images", IMAGE],
];
export const typeGroup = (a: Pick<Asset, "fileType">) => GROUPS.find(([, re]) => re.test(a.fileType))?.[0] ?? "Other";
export const TYPE_GROUPS = [...GROUPS.map(([g]) => g), "Other"];
