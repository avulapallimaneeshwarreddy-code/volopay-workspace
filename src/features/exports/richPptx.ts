import type PptxGenJS from "pptxgenjs";
import { COVER_BG, LOGO_DARK, LOGO_RATIO, LOGO_WHITE } from "./assets";
import type { RichDeck, RichItem, RichSlide } from "./richDeck";

const FONT = "Manrope";
const MONO = "Consolas";
const INK = "0A0A0F";
const DARK = "171717";
const MUTED = "5F5F66";
const LINE = "E4E4EA";
const INDIGO = "5459C4";
const ACCENT = "E0507F";
const SOFT = "F3F3FD";
const BRAND = ["FBB394", "F0507F", "C35FC0", "5459C4"];
const W = 13.333;
const X = 0.7;
const CW = W - 2 * X;

type Slide = PptxGenJS.Slide;
type Runs = PptxGenJS.TextProps[];

function titleRuns(title: string, hl: string | undefined, base: string, accent: string): Runs {
  const at = hl ? title.toLowerCase().indexOf(hl.toLowerCase()) : -1;
  if (!hl || at < 0) return [{ text: title, options: { color: base } }];
  return [
    { text: title.slice(0, at), options: { color: base } },
    { text: title.slice(at, at + hl.length), options: { color: accent } },
    { text: title.slice(at + hl.length), options: { color: base } },
  ];
}

const bands = (pptx: PptxGenJS, s: Slide, y: number, h: number) =>
  BRAND.forEach((c, i) =>
    s.addShape(pptx.ShapeType.rect, { x: (i * W) / 4, y, w: W / 4 + 0.01, h, fill: { color: c }, line: { color: c } }),
  );

function eyebrow(s: Slide, text: string | undefined, y: number, color: string) {
  if (text)
    s.addText(text.toUpperCase(), {
      x: X,
      y,
      w: CW,
      h: 0.3,
      fontFace: MONO,
      fontSize: 9.5,
      color,
      charSpacing: 3,
      margin: 0,
    });
}

function footer(s: Slide, n: number) {
  s.addText(String(n), { x: X, y: 6.95, w: 1, h: 0.3, fontFace: FONT, fontSize: 9, color: "9A9AA3", margin: 0 });
  s.addImage({ data: LOGO_DARK, x: W - X - 0.9, y: 6.93, w: 0.9, h: 0.9 / LOGO_RATIO });
}

function head(s: Slide, d: RichSlide, n: number) {
  s.background = { color: "FFFFFF" };
  eyebrow(s, d.eyebrow, 0.55, INDIGO);
  s.addText(titleRuns(d.title, d.highlight, INK, ACCENT), {
    x: X,
    y: 0.85,
    w: CW,
    h: 0.8,
    fontFace: FONT,
    fontSize: 30,
    bold: true,
    margin: 0,
    valign: "top",
  });
  if (d.subtitle)
    s.addText(d.subtitle, {
      x: X,
      y: 1.6,
      w: CW,
      h: 0.45,
      fontFace: FONT,
      fontSize: 13,
      color: MUTED,
      margin: 0,
      valign: "top",
    });
  footer(s, n);
}

function callout(pptx: PptxGenJS, s: Slide, text: string | undefined, y: number) {
  if (!text) return;
  s.addShape(pptx.ShapeType.rect, { x: X, y, w: CW, h: 0.6, fill: { color: SOFT }, line: { color: SOFT } });
  s.addShape(pptx.ShapeType.rect, { x: X, y, w: 0.06, h: 0.6, fill: { color: INDIGO }, line: { color: INDIGO } });
  s.addText(text, {
    x: X + 0.25,
    y,
    w: CW - 0.4,
    h: 0.6,
    fontFace: FONT,
    fontSize: 12,
    bold: true,
    color: INK,
    valign: "middle",
    margin: 0,
  });
}

function cards(pptx: PptxGenJS, s: Slide, d: RichSlide) {
  const n = d.items.length;
  const cols = n <= 4 && n !== 3 ? 2 : 3;
  const rows = Math.ceil(n / cols);
  const gap = 0.25;
  const cw = (CW - gap * (cols - 1)) / cols;
  const top = 2.3;
  const avail = (d.callout ? 6.1 : 6.75) - top;
  const ch = Math.min(rows === 1 ? 2.2 : 1.95, (avail - gap * (rows - 1)) / rows);
  d.items.forEach((it: RichItem, i) => {
    const x = X + (i % cols) * (cw + gap);
    const y = top + Math.floor(i / cols) * (ch + gap);
    s.addShape(pptx.ShapeType.roundRect, {
      x,
      y,
      w: cw,
      h: ch,
      rectRadius: 0.08,
      fill: { color: "FFFFFF" },
      line: { color: LINE, width: 1 },
    });
    s.addText(String(i + 1).padStart(2, "0"), {
      x: x + cw - 0.8,
      y: y + 0.18,
      w: 0.6,
      h: 0.25,
      fontFace: MONO,
      fontSize: 9,
      color: "A1A1AA",
      align: "right",
      margin: 0,
    });
    s.addText(it.heading, {
      x: x + 0.25,
      y: y + 0.2,
      w: cw - 1.1,
      h: 0.5,
      fontFace: FONT,
      fontSize: 15,
      bold: true,
      color: INK,
      margin: 0,
      valign: "top",
    });
    if (it.body)
      s.addText(it.body, {
        x: x + 0.25,
        y: y + 0.75,
        w: cw - 0.5,
        h: ch - (it.tag ? 1.45 : 1),
        fontFace: FONT,
        fontSize: 12.5,
        color: MUTED,
        margin: 0,
        valign: "top",
      });
    if (it.tag)
      s.addText(
        [
          { text: "→  ", options: { color: INDIGO } },
          { text: it.tag, options: { color: INDIGO } },
        ],
        {
          x: x + 0.25,
          y: y + ch - 0.55,
          w: cw - 0.5,
          h: 0.4,
          fontFace: FONT,
          fontSize: 11.5,
          bold: true,
          margin: 0,
          valign: "middle",
        },
      );
  });
}

function list(pptx: PptxGenJS, s: Slide, d: RichSlide) {
  const rh = Math.min(0.95, ((d.callout ? 5.9 : 6.7) - 2.3) / Math.max(d.items.length, 1));
  d.items.forEach((it, i) => {
    const y = 2.3 + i * rh;
    s.addShape(pptx.ShapeType.line, { x: X, y, w: CW, h: 0, line: { color: LINE, width: 1 } });
    s.addText(String(i + 1).padStart(2, "0"), {
      x: X,
      y,
      w: 0.9,
      h: rh,
      fontFace: FONT,
      fontSize: 22,
      bold: true,
      color: "B9BBF0",
      valign: "middle",
      margin: 0,
    });
    s.addText(it.heading, {
      x: X + 1,
      y,
      w: 4.2,
      h: rh,
      fontFace: FONT,
      fontSize: 17,
      bold: true,
      color: INK,
      valign: "middle",
      margin: 0,
    });
    s.addText(it.body ?? "", {
      x: X + 5.4,
      y,
      w: CW - 5.4,
      h: rh,
      fontFace: FONT,
      fontSize: 14,
      color: MUTED,
      valign: "middle",
      margin: 0,
    });
  });
}

function tableSlide(s: Slide, d: RichSlide) {
  const t = d.table!;
  const cell = (text: string, o: object = {}) => ({
    text,
    options: {
      fontFace: FONT,
      fontSize: 11.5,
      color: INK,
      border: { type: "solid" as const, color: LINE, pt: 0.75 },
      margin: 0.1,
      valign: "middle" as const,
      ...o,
    },
  });
  s.addTable(
    [
      t.headers.map((h) => cell(h, { bold: true, fill: { color: "F4F4F8" }, color: MUTED })),
      ...t.rows.map((r) => r.map((c, i) => cell(c, i === t.headers.length - 1 ? { color: INDIGO, bold: true } : {}))),
    ],
    { x: X, y: 2.3, w: CW, rowH: 0.5 },
  );
}

function stats(pptx: PptxGenJS, s: Slide, d: RichSlide) {
  const n = d.items.length;
  const gap = 0.25;
  const w = (CW - gap * (n - 1)) / n;
  d.items.forEach((it, i) => {
    const x = X + i * (w + gap);
    s.addShape(pptx.ShapeType.roundRect, {
      x,
      y: 2.4,
      w,
      h: 3.2,
      rectRadius: 0.1,
      fill: { color: INK },
      line: { color: INK },
    });
    s.addText(it.value ?? "", {
      x: x + 0.3,
      y: 2.7,
      w: w - 0.6,
      h: 1.1,
      fontFace: FONT,
      fontSize: 40,
      bold: true,
      color: "FBB394",
      margin: 0,
      valign: "middle",
    });
    s.addText(it.heading, {
      x: x + 0.3,
      y: 3.9,
      w: w - 0.6,
      h: 0.5,
      fontFace: FONT,
      fontSize: 14,
      bold: true,
      color: "FFFFFF",
      margin: 0,
      valign: "top",
    });
    if (it.body)
      s.addText(it.body, {
        x: x + 0.3,
        y: 4.45,
        w: w - 0.6,
        h: 1,
        fontFace: FONT,
        fontSize: 11,
        color: "A1A1AA",
        margin: 0,
        valign: "top",
      });
  });
}

function dark(
  pptx: PptxGenJS,
  s: Slide,
  d: { eyebrow?: string; title: string; highlight?: string; subtitle?: string },
  ty: number,
  waves = false,
) {
  s.background = waves ? { data: COVER_BG } : { color: DARK };
  s.addImage({ data: LOGO_WHITE, x: 0.8, y: 0.6, w: 1.7, h: 1.7 / LOGO_RATIO });
  if (d.eyebrow) {
    s.addShape(pptx.ShapeType.line, { x: X, y: ty - 0.3, w: 0.5, h: 0, line: { color: INDIGO, width: 1.5 } });
    s.addText(d.eyebrow.toUpperCase(), {
      x: X + 0.7,
      y: ty - 0.45,
      w: 8,
      h: 0.3,
      fontFace: MONO,
      fontSize: 10.5,
      color: "8B8FE8",
      charSpacing: 3,
      margin: 0,
    });
  }
  const th = Math.ceil(d.title.length / (waves ? 22 : 32)) * 0.75 + 0.1;
  s.addText(titleRuns(d.title, d.highlight, "FFFFFF", "A9ACF7"), {
    x: X,
    y: ty,
    w: waves ? 7.6 : 10.5,
    h: th,
    fontFace: FONT,
    fontSize: 42,
    bold: true,
    margin: 0,
    valign: "top",
  });
  if (d.subtitle)
    s.addText(d.subtitle, {
      x: X,
      y: ty + th + 0.25,
      w: waves ? 7 : 8.5,
      h: 0.9,
      fontFace: FONT,
      fontSize: 15,
      color: "C4C4CC",
      margin: 0,
      valign: "top",
    });
}

function closing(s: Slide, d: RichSlide) {
  const n = d.items.length;
  const gap = 0.3;
  const w = (CW - gap * (n - 1)) / n;
  d.items.forEach((it, i) => {
    const x = X + i * (w + gap);
    s.addShape("line" as never, { x, y: 5.2, w, h: 0, line: { color: "3A3A44", width: 1 } });
    s.addText(String(i + 1).padStart(2, "0"), {
      x,
      y: 5.3,
      w,
      h: 0.25,
      fontFace: MONO,
      fontSize: 9,
      color: "8B8FE8",
      margin: 0,
    });
    s.addText(it.heading, {
      x,
      y: 5.58,
      w,
      h: 0.35,
      fontFace: FONT,
      fontSize: 13,
      bold: true,
      color: "FFFFFF",
      margin: 0,
    });
    if (it.body)
      s.addText(it.body, {
        x,
        y: 5.95,
        w,
        h: 0.8,
        fontFace: FONT,
        fontSize: 10.5,
        color: "A1A1AA",
        margin: 0,
        valign: "top",
      });
  });
}

const notes = (d: RichSlide) =>
  ["Sources:", ...(d.sources.length ? d.sources.map((x) => `- ${x}`) : ["- (none)"])].join("\n");

/** Builds the deck in the Volopay design language: dark cover and closing, white content slides, hairline cards. */
export function renderRich(pptx: PptxGenJS, deck: RichDeck, sourcesNote: string): void {
  const c = pptx.addSlide();
  dark(pptx, c, deck.cover, 2.9, true);
  c.addNotes(sourcesNote);
  deck.slides.forEach((d, i) => {
    const s = pptx.addSlide();
    if (d.layout === "closing") {
      dark(
        pptx,
        s,
        { eyebrow: d.eyebrow ?? "Next steps", title: d.title, highlight: d.highlight, subtitle: d.subtitle },
        1.9,
      );
      closing(s, d);
    } else {
      head(s, d, i + 2);
      if (d.layout === "table" && d.table) tableSlide(s, d);
      else if (d.layout === "stats") stats(pptx, s, d);
      else if (d.layout === "cards") cards(pptx, s, d);
      else list(pptx, s, d);
      callout(pptx, s, d.callout, 6.2);
    }
    s.addNotes(notes(d));
  });
}
