import type { DeckOutline } from "@/contracts";
import type { StoredAsset } from "@/features/knowledge/types";

/** Slide layouts the renderer knows. Anything else the model invents falls back to "list". */
export const LAYOUTS = ["cards", "list", "table", "stats", "closing"] as const;
export type Layout = (typeof LAYOUTS)[number];

export interface RichItem {
  heading: string;
  body?: string;
  tag?: string;
  value?: string;
}
export interface RichSlide {
  layout: Layout;
  eyebrow?: string;
  title: string;
  /** Phrase inside the title that is drawn in the accent colour. */
  highlight?: string;
  subtitle?: string;
  items: RichItem[];
  table?: { headers: string[]; rows: string[][] };
  callout?: string;
  sources: string[];
}
export interface RichDeck {
  cover: { eyebrow?: string; title: string; highlight?: string; subtitle?: string };
  slides: RichSlide[];
}
export type GeneratedDeck = DeckOutline & { rich: RichDeck };

const MAX_SLIDES = 12;
const LIMIT: Record<Layout, number> = { cards: 6, list: 5, table: 0, stats: 4, closing: 4 };

const str = (v: unknown, max: number): string | undefined => {
  if (typeof v !== "string") return undefined;
  const t = v.replace(/\s+/g, " ").trim();
  return t ? t.slice(0, max) : undefined;
};

function items(v: unknown, layout: Layout): RichItem[] {
  if (!Array.isArray(v)) return [];
  const out: RichItem[] = [];
  for (const r of v as Record<string, unknown>[]) {
    const heading = str(r?.heading, 70);
    if (!heading) continue;
    out.push({ heading, body: str(r.body, 150), tag: str(r.tag, 50), value: str(r.value, 14) });
  }
  return out.slice(0, LIMIT[layout] || 5);
}

function table(v: unknown): RichSlide["table"] {
  const t = v as { headers?: unknown; rows?: unknown } | undefined;
  if (!t || !Array.isArray(t.headers) || !Array.isArray(t.rows)) return undefined;
  const headers = t.headers.map((h) => str(h, 30) ?? "").slice(0, 4);
  if (headers.length < 2) return undefined;
  const rows = (t.rows as unknown[])
    .filter(Array.isArray)
    .map((r) => headers.map((_, i) => str((r as unknown[])[i], 90) ?? ""))
    .slice(0, 7);
  return rows.length ? { headers, rows } : undefined;
}

const gapsOf = (texts: (string | undefined)[]) => [
  ...new Set(
    texts.flatMap((t) => [...(t ?? "").matchAll(/\[MISSING:\s*([^\]]+)\]/g)].map((m) => `[MISSING: ${m[1].trim()}]`)),
  ),
];

/** Validates the model's rich JSON and derives the plain outline from it. Null if unusable. */
export function parseRich(raw: string, assets: StoredAsset[], webLabels: string[] = []): GeneratedDeck | null {
  const labels = [...assets.map((a) => `${a.title} (rev ${a.revision}, ${a.library})`), ...webLabels];
  let j: { cover?: Record<string, unknown>; slides?: unknown };
  try {
    j = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(j.slides)) return null;
  const slides: RichSlide[] = [];
  for (const s of (j.slides as Record<string, unknown>[]).slice(0, MAX_SLIDES)) {
    const title = str(s?.title, 90);
    if (!title) continue;
    const layout = (LAYOUTS as readonly string[]).includes(s.layout as string) ? (s.layout as Layout) : "list";
    const tb = layout === "table" ? table(s.table) : undefined;
    const its = items(s.items, tb ? "list" : layout === "table" ? "list" : layout);
    if (!tb && its.length === 0) continue;
    const nums = Array.isArray(s.sources) ? s.sources.filter((n): n is number => Number.isInteger(n)) : [];
    slides.push({
      layout: layout === "table" && !tb ? "list" : layout,
      eyebrow: str(s.eyebrow, 40),
      title,
      highlight: str(s.highlight, 40),
      subtitle: str(s.subtitle, 160),
      items: its,
      table: tb,
      callout: str(s.callout, 180),
      sources: [...new Set(nums.map((n) => labels[n - 1]).filter(Boolean))],
    });
  }
  if (slides.length === 0) return null;
  const c = j.cover ?? {};
  const cover = {
    eyebrow: str(c.eyebrow, 50),
    title: str(c.title, 100) ?? slides[0].title,
    highlight: str(c.highlight, 40),
    subtitle: str(c.subtitle, 200),
  };
  const outline: DeckOutline["slides"] = slides.map((s) => {
    const texts = [
      s.title,
      s.subtitle,
      s.callout,
      ...s.items.flatMap((i) => [i.heading, i.body, i.tag, i.value]),
      ...(s.table?.rows.flat() ?? []),
    ];
    return {
      heading: s.title,
      bullets: s.table
        ? s.table.rows.map((r) => r.join(" | "))
        : s.items.map((i) => (i.body ? `${i.heading}: ${i.body}` : i.heading)),
      sources: s.sources,
      gaps: gapsOf(texts),
    };
  });
  return { title: cover.title, slides: outline, rich: { cover, slides } };
}
