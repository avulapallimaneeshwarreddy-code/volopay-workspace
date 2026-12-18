import PptxGenJS from "pptxgenjs";
import type { OutlineWithSources } from "./outline";

/** Real editable deck: title slide + one slide per outline entry with text boxes; sources in speaker notes. */
export async function renderPptx(o: OutlineWithSources): Promise<Uint8Array> {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.title = o.outline.title;

  const t = pptx.addSlide();
  t.addText(o.outline.title, { x: 0.7, y: 2.2, w: 12, h: 1.4, fontSize: 34, bold: true, color: "1F2937" });
  t.addText(`Audience: ${o.audience}\nPurpose: ${o.purpose}`, {
    x: 0.7,
    y: 3.8,
    w: 12,
    h: 1,
    fontSize: 16,
    color: "4B5563",
  });
  t.addNotes(`Sources: ${o.assets.map((a) => `${a.title} (rev ${a.revision})`).join("; ")}`);

  for (const s of o.outline.slides) {
    const slide = pptx.addSlide();
    slide.addText(s.heading, { x: 0.6, y: 0.4, w: 12, h: 0.9, fontSize: 28, bold: true, color: "1F2937" });
    slide.addText(
      s.bullets.map((b) => ({ text: b, options: { bullet: true, breakLine: true } })),
      { x: 0.7, y: 1.5, w: 11.8, h: s.gaps.length ? 3.9 : 5, fontSize: 18, color: "111827", valign: "top" },
    );
    if (s.gaps.length)
      slide.addText(`Gaps: ${s.gaps.join("  ")}`, {
        x: 0.7,
        y: 5.6,
        w: 11.8,
        h: 1,
        fontSize: 14,
        bold: true,
        color: "B91C1C",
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
