import type { AskAnswer, AuthContext, Citation } from "@/contracts";
import { liveDriveConfig, searchDrive } from "@/integrations/drive/live";
import { chunkText, textToPieces } from "./chunk";
import { groqAnswer } from "./llm/groq";
import { bm25, tokenize, type Hit } from "./search";
import { searchWeb } from "./web";

interface Passage {
  title: string;
  text: string;
  cite: Citation;
}

const PASSAGE_CHARS = 1200;
const MAX_PASSAGES = 9;

/** Raw (unstemmed) content words for Drive's full-text query. */
export const keywordsOf = (q: string) =>
  [...new Set(q.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [])].filter((w) => tokenize(w).length).slice(0, 5);

async function drivePassages(ctx: AuthContext, question: string): Promise<Passage[]> {
  const cfg = liveDriveConfig();
  if (!cfg) return [];
  try {
    const files = await searchDrive(cfg, ctx.email, keywordsOf(question));
    const out: Passage[] = [];
    for (const f of files) {
      const best = bm25(question, chunkText(f.id, textToPieces(f.text)))[0];
      if (!best || best.coverage < 0.3) continue;
      out.push({
        title: f.name,
        text: best.chunk.text.slice(0, PASSAGE_CHARS),
        cite: {
          assetId: `drive:${f.id}`,
          title: f.name,
          excerpt: best.chunk.text.slice(0, 320),
          section: f.path || undefined,
          url: f.url,
        },
      });
    }
    return out;
  } catch (err) {
    console.warn("ask drive: failed", err instanceof Error ? err.message : err);
    return [];
  }
}

/**
 * Answers from every permitted source at once: Library hits the caller may read, Shared Drive files
 * (the caller's own Drive permissions when impersonation is on), and live web results. Returns null
 * when there is no passage or the model fails, so the caller keeps its deterministic answer.
 */
export async function askLive(
  ctx: AuthContext,
  question: string,
  strongLibrary: Hit[],
  libraryCite: (h: Hit) => Citation,
  /** When the user narrowed to one library, only that library is searched. */
  scoped: boolean,
  webWanted: boolean,
  diag: { note?: string } = {},
): Promise<AskAnswer | null> {
  const [drive, web] = scoped
    ? [[], []]
    : await Promise.all([drivePassages(ctx, question), webWanted ? searchWeb(question) : Promise.resolve([])]);
  const passages: Passage[] = [
    ...strongLibrary.slice(0, 4).map((h) => ({
      title: h.asset.title,
      text: h.chunk.text.slice(0, PASSAGE_CHARS),
      cite: libraryCite(h),
    })),
    ...drive,
    ...web.slice(0, 4).map((w, i) => ({
      title: `${w.title} (web)`,
      text: w.text.slice(0, 800),
      cite: { assetId: `web:${i + 1}`, title: w.title, excerpt: w.text.slice(0, 320), url: w.url },
    })),
  ].slice(0, MAX_PASSAGES);
  const found = `library ${Math.min(strongLibrary.length, 4)}, drive ${drive.length}, web ${web.length}`;
  if (!passages.length) {
    diag.note = `No sources found (${found}${webWanted && !process.env.TAVILY_API_KEY ? "; web search key missing" : ""}).`;
    return null;
  }
  const g: { error?: string } = {};
  const llm = await groqAnswer(
    question,
    passages.map((p) => ({ title: p.title, text: p.text })),
    process.env,
    fetch,
    g,
  );
  if (!llm) {
    diag.note = `The AI step failed (${g.error ?? "unknown"}; sources: ${found}).`;
    return null;
  }
  if (llm.evidence === "none") return { answer: llm.answer, citations: [], evidence: "none" };
  const renum = new Map(llm.cited.map((n, i) => [n, i + 1]));
  return {
    answer: llm.answer.replace(/\[(\d+)\]/g, (_, n) => `[${renum.get(Number(n))}]`),
    citations: llm.cited.map((n) => passages[n - 1].cite),
    evidence: llm.evidence,
  };
}
