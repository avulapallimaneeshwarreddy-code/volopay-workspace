import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { AuthContext, Contact, MailProvider } from "@/contracts";
import { setRepo as setKnowledgeRepo } from "@/features/knowledge";
import { createFixtureRepo } from "@/features/knowledge/fixture-repo";
import { chunkText, textToPieces } from "@/features/knowledge/chunk";
import type { KnowledgeRepo, StoredAsset } from "@/features/knowledge/types";
import { setAssetCatalog } from "./assets";
import { FileRepo } from "./file-repo";
import { setMailProviderForTests } from "./mail";
import { setRepoForTests } from "./repo";
import { createDraft, saveRequest, sendEmail } from "./index";

const WS = "00000000-0000-0000-0000-0000000000a1";
const sender: AuthContext = { userId: "u1", email: "u1@x.test", workspaceId: WS, role: "member", teams: ["sales"] };
const contact: Contact = {
  id: "c1",
  fullName: null,
  designation: "Head of Partnerships",
  organization: "Example Bank",
  orgRoles: ["issuer"],
  market: "India",
  capabilities: [],
  linkedinUrl: null,
  evidence: [],
  verification: "role_level_only",
  source: "seeded_directory",
  synthetic: true,
};
const baseFields = {
  need: "Introduction to the partnerships team",
  why: "",
  market: "India",
  product: "Issuing API",
  capability: "",
  requestType: "technical_partnership" as const,
  companies: [{ name: "Example Bank" }],
  desiredNextStep: "",
};

// Synthetic sample figures (not real company data).
const FACTS_MD = `# Company facts
| Fact | Write it as | Label used |
|---|---|---|
| Customers | 1,234+ | sample teams use the product |
| Payments processed | $9M+ | in sample payments processed |
| Funding | $7M+ | raised in the sample round |

**Live markets:** UK, Testonia, India (eyebrow text). Sampleland is coming.`;
const flyerDef = {
  title: "Company overview flyer",
  tags: ["marketing", "overview", "company", "flyer"],
  description: [{ section: "Sample flyer", text: "Synthetic test description of a company overview flyer." }],
};
const UNAPPROVED_MD = `# Numbers
| Fact | Write it as | Label used |
|---|---|---|
| Customers | 99,999+ | unapproved customers |`;

const ids = {
  flyer: "10000000-0000-4000-8000-000000000001",
  facts: "10000000-0000-4000-8000-000000000002",
  internal: "10000000-0000-4000-8000-000000000003",
  leadership: "10000000-0000-4000-8000-000000000004",
};
const PDF_BYTES = new TextEncoder().encode("%PDF-1.4 fake flyer bytes");

const mk = (o: Partial<StoredAsset> & Pick<StoredAsset, "id" | "title">): StoredAsset => ({
  library: "product",
  owner: "p",
  fileType: "md",
  publishState: "live",
  revision: 1,
  tags: ["marketing"],
  approvedForExternal: true,
  restricted: false,
  workspaceId: WS,
  publishedForAll: true,
  createdAt: "2026-12-18T00:00:00.000Z",
  sizeBytes: 10,
  contentType: "text/markdown",
  ...o,
});

async function seedKnowledge(kr: KnowledgeRepo) {
  await kr.insertAsset(
    mk({
      id: ids.flyer,
      title: flyerDef.title,
      fileType: "pdf",
      tags: flyerDef.tags,
      revision: 3,
      contentType: "application/pdf",
    }),
    chunkText(ids.flyer, flyerDef.description),
    { bytes: PDF_BYTES, contentType: "application/pdf", name: "company-overview-flyer.pdf" },
  );
  const md = (id: string, title: string, text: string, o: Partial<StoredAsset> = {}) =>
    kr.insertAsset(mk({ id, title, ...o }), chunkText(id, textToPieces(text)), {
      bytes: new TextEncoder().encode(text),
      contentType: "text/markdown",
      name: "x.md",
    });
  await md(ids.facts, "PMM guide: facts and names", FACTS_MD);
  await md(ids.internal, "PMM guide: internal issuing notes", UNAPPROVED_MD, { approvedForExternal: false });
  await md(ids.leadership, "Leadership issuing deck", "# Plan\nsecret", {
    library: "leadership",
    restricted: true,
    publishedForAll: false,
  });
}

let dir: string;
let kr: KnowledgeRepo;
let sendMock: ReturnType<typeof vi.fn>;

beforeEach(async () => {
  dir = mkdtempSync(path.join(tmpdir(), "collateral-"));
  process.env.OUTREACH_DATA_DIR = dir;
  setRepoForTests(new FileRepo(dir));
  sendMock = vi.fn(async () => ({ providerMessageId: "pm-1", accepted: true }));
  setMailProviderForTests({ id: "test_sink", send: sendMock as MailProvider["send"] });
  kr = createFixtureRepo(null);
  await seedKnowledge(kr);
  setKnowledgeRepo(kr);
  setAssetCatalog(null); // real knowledge-backed catalog
});
afterEach(() => {
  setKnowledgeRepo(undefined);
  setRepoForTests(null);
  setMailProviderForTests(null);
  setAssetCatalog(null);
  rmSync(dir, { recursive: true, force: true });
});

async function draftWith(fields: Partial<typeof baseFields>, extra: { pastedConversation?: string } = {}) {
  const req = await saveRequest(sender, { fields: { ...baseFields, ...fields }, stage: "researching" });
  return createDraft(sender, {
    requestId: req.id,
    contactId: "c1",
    contact,
    senderName: "Sam",
    desiredNextStep: "a 20 minute call",
    channel: "email",
    ...extra,
  });
}
const sendIn = (draftId: string, attachmentAssetIds: string[], key: string) => ({
  draftId,
  to: "a@b.test",
  mailboxId: "mb",
  subject: "Hi",
  body: "Body",
  attachmentAssetIds,
  idempotencyKey: key,
});

describe("attachment recommendation from the knowledge library", () => {
  it("recommends the company overview flyer when the partner wants context", async () => {
    const d = await draftWith({}, { pastedConversation: "They asked for some background on Volopay before a call." });
    expect(d.recommendedAttachment).toMatchObject({ assetId: ids.flyer, title: "Company overview flyer", revision: 3 });
    expect(d.recommendedAttachment?.reason).toMatch(/approved for external use/i);
    expect(d.body).toContain('I have attached "Company overview flyer"');
  });

  it("recommends nothing for a short intro", async () => {
    const d = await draftWith({});
    expect(d.recommendedAttachment).toBeNull();
    expect(d.body).not.toContain("attached");
  });

  it("never recommends unapproved or unreadable assets, even on a topic match", async () => {
    const d = await draftWith({ need: "issuing notes", capability: "issuing", product: "Issuing" });
    expect(d.recommendedAttachment).toBeNull();
  });
});

describe("attachment gating at send", () => {
  it("attaches the stored bytes for an approved, readable asset", async () => {
    const d = await draftWith({});
    const r = await sendEmail(sender, sendIn(d.id, [ids.flyer], "key-flyer-ok-1"));
    expect(r.state).toBe("sent");
    const att = sendMock.mock.calls[0][0].attachments;
    expect(att).toHaveLength(1);
    expect(att[0].filename).toBe("company-overview-flyer.pdf");
    expect(Buffer.from(att[0].content).equals(Buffer.from(PDF_BYTES))).toBe(true);
  });

  it("refuses unapproved, unreadable (restricted) and missing assets without sending", async () => {
    const d = await draftWith({});
    for (const [i, id] of [ids.internal, ids.leadership, "10000000-0000-4000-8000-0000000000ff"].entries())
      await expect(sendEmail(sender, sendIn(d.id, [id], `key-refused-${i}-x`))).rejects.toMatchObject({
        code: expect.stringMatching(/forbidden|not_found/),
      });
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("rechecks approval at send time, not at draft time", async () => {
    const d = await draftWith({}, { pastedConversation: "Please share an overview first." });
    expect(d.recommendedAttachment?.assetId).toBe(ids.flyer);
    const a = await kr.getAsset(WS, ids.flyer);
    a!.approvedForExternal = false; // approval withdrawn after the draft
    await expect(sendEmail(sender, sendIn(d.id, [ids.flyer], "key-revoked-1"))).rejects.toMatchObject({
      code: "forbidden",
    });
    expect(sendMock).not.toHaveBeenCalled();
  });
});

describe("facts cited from approved documents", () => {
  it("adds at most two sentences built only from approved facts, with sources", async () => {
    const d = await draftWith({});
    expect(d.body).toContain(
      "For context, 1,234+ sample teams use the product, with $9M+ in sample payments processed.",
    );
    expect(d.body).toContain("We are live in UK, Testonia and India.");
    expect(d.body).not.toContain("99,999");
    expect(d.body).not.toContain("$7M"); // not used: only customers, payments and markets are cited
    expect(d.sources.length).toBeGreaterThanOrEqual(2);
    for (const s of d.sources) {
      expect([ids.facts, ids.flyer]).toContain(s.assetId); // both are approved for external use
      expect(s.assetId).not.toBe(ids.internal);
      expect(s.excerpt.length).toBeGreaterThan(0);
    }
    expect(d.sources.map((s) => s.excerpt).join(" ")).toMatch(/1,234\+/);
  });

  it("cites nothing when no approved asset holds the facts", async () => {
    const a = await kr.getAsset(WS, ids.facts);
    a!.approvedForExternal = false;
    const d = await draftWith({});
    expect(d.sources.map((s) => s.assetId)).not.toContain(ids.facts);
    expect(d.body).not.toContain("1,234+"); // customers/payments come only from the facts table
  });

  it("skips the live-markets sentence for a market that is not live", async () => {
    const d = await draftWith({ market: "Sampleland" });
    expect(d.body).toContain("1,234+ sample teams");
    expect(d.body).not.toContain("We are live in");
  });

  it("does not cite on linkedin notes", async () => {
    const req = await saveRequest(sender, { fields: baseFields, stage: "researching" });
    const d = await createDraft(sender, {
      requestId: req.id,
      contactId: "c1",
      contact,
      senderName: "Sam",
      desiredNextStep: "chat",
      channel: "linkedin_note",
    });
    expect(d.sources).toEqual([]);
  });
});
