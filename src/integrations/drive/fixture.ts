import { FOLDER_MIME, type DriveClient, type DriveItem } from "./types";

const T = "2026-12-01T00:00:00.000Z";
const DOC = "application/vnd.google-apps.document";
const f = (id: string, name: string, mimeType = DOC): DriveItem => ({
  id,
  name,
  mimeType,
  modifiedTime: T,
  size: 2000,
});
const dir = (id: string, name: string): DriveItem => ({ id, name, mimeType: FOLDER_MIME, modifiedTime: T });

/** Synthetic Shared Drive used in fixture mode and tests. All names and text are invented. */
export const SAMPLE_TREE: Record<string, DriveItem[]> = {
  "sample-root": [
    dir("sample-partner", "Partnerships"),
    dir("sample-product", "Product"),
    dir("sample-hiring", "Hiring"),
    dir("sample-meet", "Meeting notes"),
  ],
  "sample-partner": [
    f("sp-1", "Sample partner onboarding guide"),
    f("sp-2", "Sample co-marketing checklist.md", "text/markdown"),
    f("sp-3", "Partner performance review Q3"),
    f("sp-4", "Logo pack.zip", "application/zip"),
  ],
  "sample-product": [
    f("pr-1", "Sample cards feature overview"),
    f("pr-2", "Roadmap sheet", "application/vnd.google-apps.spreadsheet"),
  ],
  "sample-hiring": [f("hi-1", "Sample interview scorecard")],
  "sample-meet": [f("me-1", "Sample weekly sync")],
};

export function createFixtureClient(tree = SAMPLE_TREE): DriveClient {
  const all = Object.values(tree).flat();
  return {
    label: "Sample Drive (fixture data, not your Google Drive)",
    async folder(id) {
      if (id === "sample-root") return { id, name: "Sample Shared Drive" };
      const d = all.find((x) => x.id === id && x.mimeType === FOLDER_MIME);
      if (!d) throw new Error("Drive returned 404");
      return { id, name: d.name };
    },
    async list(id) {
      return tree[id] ?? [];
    },
    async fetch(item) {
      const text = `# ${item.name}\n\nSynthetic sample text for ${item.name}. Invented for testing only.\n`;
      return { name: item.mimeType === DOC ? `${item.name}.txt` : item.name, bytes: new TextEncoder().encode(text) };
    },
  };
}
