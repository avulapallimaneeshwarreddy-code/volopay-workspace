import type { Chunk } from "./types";

const MAX = 700;
type Piece = { text: string; section?: string; page?: number };

/** Split text into chunks of ~700 chars, tracking markdown heading sections and optional pages. */
export function chunkText(assetId: string, pieces: Piece[]): Chunk[] {
  const out: Chunk[] = [];
  for (const p of pieces) {
    let buf = "";
    const flush = () => {
      const t = buf.trim();
      if (t)
        out.push({
          id: `${assetId}:${out.length}`,
          assetId,
          ord: out.length,
          text: t,
          section: p.section,
          page: p.page,
        });
      buf = "";
    };
    for (const para of p.text.split(/\n{2,}/)) {
      if (buf && buf.length + para.length > MAX) flush();
      buf += (buf ? "\n\n" : "") + para;
      while (buf.length > MAX * 2) {
        const cut = buf.lastIndexOf(". ", MAX) > 0 ? buf.lastIndexOf(". ", MAX) + 1 : MAX;
        out.push({
          id: `${assetId}:${out.length}`,
          assetId,
          ord: out.length,
          text: buf.slice(0, cut).trim(),
          section: p.section,
          page: p.page,
        });
        buf = buf.slice(cut);
      }
    }
    flush();
  }
  return out;
}

/** Markdown/plain text -> pieces split at headings (section). */
export function textToPieces(text: string): Piece[] {
  const pieces: Piece[] = [];
  let section: string | undefined;
  let buf: string[] = [];
  const flush = () => {
    const t = buf.join("\n").trim();
    if (t) pieces.push({ text: t, section });
    buf = [];
  };
  for (const line of text.replace(/\r\n/g, "\n").split("\n")) {
    const m = /^#{1,6}\s+(.*)$/.exec(line);
    if (m) {
      flush();
      section = m[1].trim();
    } else buf.push(line);
  }
  flush();
  return pieces;
}
