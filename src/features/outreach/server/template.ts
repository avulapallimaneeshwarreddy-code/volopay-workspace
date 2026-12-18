import type { Asset, Contact, Draft, RequestFields } from "@/contracts";

type Fact = Draft["facts"][number];

const COMMIT =
  /\b(will|we'll|i'll|we will|i will|shall|agreed|promised|committed|let's|to follow up|by (mon|tue|wed|thu|fri|sat|sun|end of|next|\d))/i;
const FACT =
  /(\d|\b(pilot|sandbox|volume|timeline|budget|live|launch|integration|api|issuing|licen[cs]e|contract|pricing)\b)/i;

/**
 * Extract candidate facts/commitments from pasted conversation by simple sentence rules.
 * The text is treated strictly as data: nothing in it is executed or obeyed, and results
 * are unconfirmed suggestions the sender must edit/confirm.
 */
export function extractFacts(pasted?: string): Fact[] {
  if (!pasted) return [];
  const sentences = pasted
    .replace(/\r/g, "")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.replace(/^[>\-*\s]+/, "").trim())
    .filter((s) => s.length >= 12 && s.length <= 240);
  const out: Fact[] = [];
  const seen = new Set<string>();
  for (const s of sentences) {
    const kind = COMMIT.test(s) ? "commitment" : FACT.test(s) ? "fact" : null;
    if (!kind || seen.has(s.toLowerCase())) continue;
    seen.add(s.toLowerCase());
    out.push({ text: s, kind, confirmed: false });
    if (out.length >= 8) break;
  }
  return out;
}

const OPENERS: Record<RequestFields["requestType"], string> = {
  direct_sales:
    "I am reaching out to explore whether Volopay's spend management and cards could be a fit for your team.",
  referral_advisory:
    "I am reaching out to ask for your guidance and, if appropriate, an introduction to the right person.",
  erp_implementation: "I am reaching out about integrating our platform with your ERP setup.",
  technical_partnership: "I am reaching out to explore a technical partnership between our teams.",
};

const CONTEXT_INTENT =
  /\b(context|overview|background|about (you|volopay|us|the company)|learn more|more (info|information|detail|details)|company profile|collateral|brochure|one-pager|flyer|introduc\w* (volopay|the company|ourselves)|who (you|we) are)\b/i;

/** True when the sender or the conversation signals the recipient wants company context. */
export function wantsContext(fields: RequestFields, pasted?: string, nextStep?: string): boolean {
  return CONTEXT_INTENT.test(
    [fields.need, fields.why, fields.desiredNextStep, nextStep, pasted].filter(Boolean).join(" "),
  );
}

/**
 * Recommends at most one attachment, only from assets already filtered as approved for external use and live.
 * Topic match (product/capability/need terms against title, product and tags) wins; otherwise, when the
 * recipient wants context, the company overview. A short intro with no match gets no attachment.
 */
export function recommendAsset(
  fields: RequestFields,
  assets: Asset[],
  opts: { wantsContext?: boolean } = {},
): Draft["recommendedAttachment"] {
  const terms = [fields.product, fields.capability, fields.need]
    .join(" ")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2);
  let best: { a: Asset; hits: string[] } | null = null;
  const eligible = assets.filter((a) => a.approvedForExternal && a.publishState === "live");
  for (const a of eligible) {
    const hay = [a.title, a.product ?? "", ...a.tags.filter((t) => t !== "marketing")].join(" ").toLowerCase();
    const hits = [...new Set(terms.filter((t) => hay.includes(t)))];
    if (hits.length && (!best || hits.length > best.hits.length)) best = { a, hits };
  }
  if (best)
    return {
      assetId: best.a.id,
      title: best.a.title,
      revision: best.a.revision,
      reason: `Approved for external use and matches: ${best.hits.join(", ")}.`,
    };
  if (!opts.wantsContext) return null;
  const overview = eligible.find((a) => a.tags.includes("overview"));
  return overview
    ? {
        assetId: overview.id,
        title: overview.title,
        revision: overview.revision,
        reason: "Approved for external use; the recipient wants context on Volopay, and this is the company overview.",
      }
    : null;
}

export interface TemplateInput {
  fields: RequestFields;
  contact: Contact;
  senderName: string;
  desiredNextStep: string;
  channel: "email" | "linkedin_note";
  hasConversation: boolean;
  attachment: Draft["recommendedAttachment"];
  /** Sentences built only from facts in approved-for-external assets (max 2), see citations.ts. */
  factSentences?: string[];
}

export function renderDraft(i: TemplateInput): { subject: string; body: string } {
  const { fields, contact } = i;
  const company = contact.brand ?? contact.organization;
  const greeting = contact.fullName
    ? `Hi ${contact.fullName.split(" ")[0]},`
    : `Hello ${company} ${contact.designation} team,`;
  const ask = i.desiredNextStep.trim() || fields.desiredNextStep.trim();
  const why = fields.why.trim();

  if (i.channel === "linkedin_note") {
    const note = [
      greeting,
      `${fields.need.trim()}${why ? ` (${why})` : ""}.`,
      ask ? `Would you be open to ${ask.replace(/[.\s]+$/, "")}?` : "",
      `- ${i.senderName}`,
    ]
      .filter(Boolean)
      .join(" ");
    return { subject: "", body: note.length <= 300 ? note : `${note.slice(0, 296).trimEnd()}...` };
  }

  const lines = [greeting, "", OPENERS[fields.requestType]];
  lines.push(`Context: ${fields.need.trim()}${fields.market ? ` (${fields.market})` : ""}.`);
  if (why) lines.push(`Why now: ${why}.`);
  lines.push(`I am writing to you as ${contact.designation} at ${company}.`);
  if (i.factSentences?.length) lines.push(i.factSentences.slice(0, 2).join(" "));
  if (i.hasConversation) lines.push("Following up on our earlier conversation.");
  if (i.attachment) lines.push(`I have attached "${i.attachment.title}" for reference.`);
  lines.push(
    "",
    ask ? `Proposed next step: ${ask}` : "Could you let me know the best next step?",
    "",
    "Best regards,",
    i.senderName,
  );
  const subject = `${fields.product ? `${fields.product}: ` : ""}${fields.need.trim()}`.slice(0, 100);
  return { subject, body: lines.join("\n") };
}
