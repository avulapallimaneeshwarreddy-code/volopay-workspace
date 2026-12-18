import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import type { OutlineWithSources } from "./outline";

export async function renderDocx(o: OutlineWithSources): Promise<Uint8Array> {
  const children: Paragraph[] = [
    new Paragraph({ text: o.outline.title, heading: HeadingLevel.TITLE }),
    new Paragraph({
      children: [new TextRun({ text: `Audience: ${o.audience}. Purpose: ${o.purpose}.`, italics: true })],
    }),
  ];
  for (const s of o.outline.slides) {
    children.push(new Paragraph({ text: s.heading, heading: HeadingLevel.HEADING_1 }));
    for (const b of s.bullets) children.push(new Paragraph({ text: b, bullet: { level: 0 } }));
    for (const g of s.gaps)
      children.push(new Paragraph({ children: [new TextRun({ text: g, bold: true, color: "B91C1C" })] }));
    if (s.sources.length)
      children.push(
        new Paragraph({
          children: [new TextRun({ text: `Sources: ${s.sources.join("; ")}`, size: 18, color: "6B7280" })],
        }),
      );
  }
  const doc = new Document({ sections: [{ children }] });
  return new Uint8Array(await Packer.toBuffer(doc));
}
