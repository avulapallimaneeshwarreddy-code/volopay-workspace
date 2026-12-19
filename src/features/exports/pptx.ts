import PptxGenJS from "pptxgenjs";
import type { OutlineWithSources } from "./outline";
import { renderRich } from "./richPptx";

/** Real editable deck: title slide + one slide per outline entry with text boxes; sources in speaker notes. */
export async function renderPptx(o: OutlineWithSources): Promise<Uint8Array> {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.title = o.outline.title;
  if (o.rich) {
    renderRich(pptx, o.rich, `Sources: ${o.assets.map((a) => `${a.title} (rev ${a.revision})`).join("; ")}`);
    return (await pptx.write({ outputType: "nodebuffer" })) as Buffer;
  }

  const FONT = "Manrope";
  const BRAND = ["FBB394", "F0507F", "C35FC0", "5459C4"];
  const band = (sl: PptxGenJS.Slide, y: number, h: number) =>
    BRAND.forEach((c, i) =>
      sl.addShape("rect", { x: i * 3.33, y, w: 3.34, h, fill: { color: c }, line: { color: c } }),
    );

  const t = pptx.addSlide();
  t.background = { color: "000000" };
  band(t, 0, 0.35);
  t.addText(o.outline.title, {
    x: 0.7,
    y: 2.0,
    w: 12,
    h: 1.6,
    fontFace: FONT,
    fontSize: 36,
    bold: true,
    color: "FFFFFF",
  });
  t.addText(`Audience: ${o.audience}\nPurpose: ${o.purpose}`, {
    x: 0.7,
    y: 3.9,
    w: 12,
    h: 1,
    fontFace: FONT,
    fontSize: 16,
    color: "FBB394",
  });
  t.addText("Volopay", { x: 0.7, y: 6.6, w: 4, h: 0.5, fontFace: FONT, fontSize: 14, bold: true, color: "FFFFFF" });
  t.addNotes(`Sources: ${o.assets.map((a) => `${a.title} (rev ${a.revision})`).join("; ")}`);

  for (const s of o.outline.slides) {
    const slide = pptx.addSlide();
    slide.background = { color: "FBFBFD" };
    band(slide, 0, 0.12);
    slide.addText(s.heading, {
      x: 0.6,
      y: 0.4,
      w: 12,
      h: 0.9,
      fontFace: FONT,
      fontSize: 28,
      bold: true,
      color: "000000",
    });
    slide.addText(
      s.bullets.map((b) => ({ text: b, options: { bullet: true, breakLine: true } })),
      {
        x: 0.7,
        y: 1.5,
        w: 11.8,
        h: s.gaps.length ? 3.9 : 5,
        fontFace: FONT,
        fontSize: 18,
        color: "1D1D1F",
        valign: "top",
      },
    );
    if (s.gaps.length)
      slide.addText(`Gaps: ${s.gaps.join("  ")}`, {
        x: 0.7,
        y: 5.6,
        w: 11.8,
        h: 1,
        fontFace: FONT,
        fontSize: 14,
        bold: true,
        color: "F0507F",
      });
    slide.addNotes(
      [
        `Sources:`,
        ...(s.sources.length ? s.sources.map((x) => `- ${x}`) : ["- (none)"]),
        ...(s.gaps.length ? ["Gaps:", ...s.gaps.map((g) => `- ${g}`)] : []),
      ].join("\n"),
    );
  }
  return (await pptx.write({ outputType: "nodebuffer" })) as Buffer;
}
