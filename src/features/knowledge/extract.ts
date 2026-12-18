import { inflateSync } from "node:zlib";
import type { Chunk } from "./types";
import { chunkText, textToPieces } from "./chunk";

export const SUPPORTED_TYPES = ["txt", "md", "docx", "pdf"] as const;
export type SupportedType = (typeof SUPPORTED_TYPES)[number];

export function fileTypeOf(name: string): string {
  return (name.split(".").pop() ?? "").toLowerCase();
}

const decodeXml = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");

async function docxPieces(bytes: Uint8Array) {
  // jszip is a transitive dependency of docx/pptxgenjs.
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(bytes);
  const xml = await zip.file("word/document.xml")?.async("string");
  if (!xml) throw new Error("not a valid docx");
  const pieces: { text: string; section?: string }[] = [];
  let section: string | undefined;
  for (const p of xml.split("</w:p>")) {
    const text = decodeXml([...p.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join(""));
    if (!text.trim()) continue;
    if (/<w:pStyle w:val="(Heading|Title)/i.test(p)) section = text.trim();
    else pieces.push({ text, section });
  }
  return pieces;
}

/** Best-effort PDF text: handles Flate or uncompressed content streams with Tj/TJ operators. One stream ~ one page. */
function pdfPieces(bytes: Uint8Array) {
  const buf = Buffer.from(bytes);
  const raw = buf.toString("latin1");
  const pieces: { text: string; page?: number }[] = [];
  let page = 0;
  for (const m of raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    let content = m[1];
    try {
      content = inflateSync(Buffer.from(content, "latin1")).toString("latin1");
    } catch {
      /* uncompressed */
    }
    if (!/\b(Tj|TJ)\b/.test(content)) continue;
    const lines: string[] = [];
    for (const op of content.matchAll(/\[((?:[^\]\\]|\\.)*)\]\s*TJ|\(((?:[^)\\]|\\.)*)\)\s*Tj/g)) {
      const src = op[1] ?? op[2];
      const parts = [...src.matchAll(/\(((?:[^)\\]|\\.)*)\)/g)].map((x) => x[1]);
      lines.push((op[1] !== undefined ? parts.join("") : src).replace(/\\([()\\])/g, "$1"));
    }
    page += 1;
    if (lines.length) pieces.push({ text: lines.join("\n"), page });
  }
  return pieces;
}

export async function extractChunks(assetId: string, name: string, bytes: Uint8Array): Promise<Chunk[]> {
  const type = fileTypeOf(name);
  if (type === "txt" || type === "md") return chunkText(assetId, textToPieces(Buffer.from(bytes).toString("utf8")));
  if (type === "docx") return chunkText(assetId, await docxPieces(bytes));
  if (type === "pdf") return chunkText(assetId, pdfPieces(bytes));
  throw new Error(`unsupported file type: ${type || "unknown"}`);
}
