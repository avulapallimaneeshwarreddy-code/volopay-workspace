import type { AskAnswer, AuthContext, Citation } from "@/contracts";
import { AskInput } from "@/contracts";
import { aiProvider } from "@/integrations/ai";
import { askLive } from "./ask-live";
import { groqConfigured } from "./llm/groq";
import { llmAnswer, type LlmAnswer } from "./llm/answer";
import { search, tokenize, type Hit } from "./search";
import { errR, okR, type Result } from "./types";

const numbersOf = (s: string) => new Set(s.match(/\d[\d,]*(?:\.\d+)?/g)?.map((n) => n.replace(/,/g, "")) ?? []);

/** Best sentence(s) of a chunk for the query. */
export function bestExcerpt(text: string, terms: string[]): string {
  const sentences = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  let best = sentences[0] ?? text;
  let bestScore = -1;
  for (const s of sentences) {
    const toks = new Set(tokenize(s));
    const sc = terms.filter((t) => toks.has(t)).length;
    if (sc > bestScore) {
      best = s;
      bestScore = sc;
    }
  }
  return best.length > 320 ? best.slice(0, 317) + "..." : best;
}

function toCitation(h: Hit): Citation {
  const driveId = h.asset.tags.find((t) => t.startsWith("drive:"))?.slice(6);
  if (driveId)
    return {
      assetId: `drive:${driveId}`,
      title: h.asset.title,
      excerpt: bestExcerpt(h.chunk.text, h.queryTerms),
      section: h.chunk.section,
      page: h.chunk.page,
      url: `https://drive.google.com/open?id=${encodeURIComponent(driveId)}`,
    };
  return {
    assetId: h.asset.id,
    title: h.asset.title,
    excerpt: bestExcerpt(h.chunk.text, h.queryTerms),
    section: h.chunk.section,
    page: h.chunk.page,
    url: `/library/${h.asset.library}?asset=${h.asset.id}`,
  };
}

/** Different assets quoting disjoint numbers about the same subject => conflicting. */
function isConflicting(cites: { c: Citation; hit: Hit }[]): boolean {
  for (let i = 0; i < cites.length; i++)
    for (let j = i + 1; j < cites.length; j++) {
      const a = cites[i],
        b = cites[j];
      if (a.c.assetId === b.c.assetId) continue;
      const na = numbersOf(a.c.excerpt),
        nb = numbersOf(b.c.excerpt);
      if (!na.size || !nb.size || [...na].some((n) => nb.has(n))) continue;
      const ta = new Set(tokenize(a.c.excerpt));
      const shared = tokenize(b.c.excerpt).filter((t) => ta.has(t) && !/^\d/.test(t) && a.hit.queryTerms.includes(t));
      if (new Set(shared).size >= 2) return true;
    }
  return false;
}

function distinctCites(strong: Hit[]) {
  const seen = new Set<string>();
  return strong
    .filter((h) => !seen.has(h.asset.id) && !!seen.add(h.asset.id))
    .slice(0, 3)
    .map((h) => ({ c: toCitation(h), hit: h }));
}

export const NO_EVIDENCE =
  "No supporting evidence was found in the documents you can access, so I can't answer this from the library.";

export async function ask(ctx: AuthContext, input: unknown): Promise<Result<AskAnswer>> {
  const parsed = AskInput.safeParse(input);
  if (!parsed.success) return errR("validation", "Invalid question", parsed.error.issues);
  const { question, library } = parsed.data;

  const hits = await search(ctx, question, { library, limit: 8 });
  const strong = hits.filter((h) => h.coverage >= 0.4);
  const diag: { note?: string } = {};
  if (groqConfigured()) {
    // Web only when the library does not already answer the question well.
    const live = await askLive(
      ctx,
      question,
      strong,
      toCitation,
      !!library,
      !strong.length || strong[0].coverage < 0.67,
    );
    if (live) return okR(live);
  }
  const why = diag.note ? ` ${diag.note}` : "";
  if (!strong.length) return okR({ answer: NO_EVIDENCE + why, citations: [], evidence: "none" });

  // One citation per asset first (diversity), up to 3.
  const cites = distinctCites(strong);
  const citations = cites.map((x) => x.c);
  const conflicting = isConflicting(cites);
  const evidence: AskAnswer["evidence"] = conflicting
    ? "conflicting"
    : strong[0].coverage >= 0.67
      ? "supported"
      : "partial";

  const lines = citations.map(
    (c, i) =>
      `[${i + 1}] ${c.excerpt} (${c.title}${c.section ? `, ${c.section}` : ""}${c.page ? `, p.${c.page}` : ""})`,
  );
  const head =
    evidence === "conflicting"
      ? "The sources disagree, so I can't give a single answer. Please confirm with the owners:"
      : evidence === "partial"
        ? "Only part of this is covered in the Library text I can read (some Drive files may not be text-indexed yet). What I found:"
        : "From the library:";
  const answer = `${head}\n${lines.join("\n")}${why ? `\n\n(${why.trim()})` : ""}`;
  if (evidence !== "conflicting" && aiProvider() === "anthropic") {
    const sources = strong.slice(0, 5);
    const llm = await llmAnswer(
      question,
      sources.map((h) => ({ title: h.asset.title, text: h.chunk.text.slice(0, 2000) })),
    );
    if (llm) return okR(fromLlm(llm, sources));
  }
  return okR({ answer, citations, evidence });
}

/** Keeps only the passages the model cited, renumbered [1..k] in order of first use. */
export function fromLlm(llm: LlmAnswer, sources: Hit[]): AskAnswer {
  if (llm.evidence === "none") return { answer: NO_EVIDENCE, citations: [], evidence: "none" };
  const renum = new Map(llm.cited.map((n, i) => [n, i + 1]));
  const answer = llm.answer.replace(/\[(\d+)\]/g, (_, n) => `[${renum.get(Number(n))}]`);
  return { answer, citations: llm.cited.map((n) => toCitation(sources[n - 1])), evidence: llm.evidence };
}
