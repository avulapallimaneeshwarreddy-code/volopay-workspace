import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { AuthContext, Contact } from "@/contracts";
import { FileRepo } from "./file-repo";
import { setRepoForTests } from "./repo";
import { setMailProviderForTests } from "./mail";
import { setAssetCatalog } from "./assets";
import {
  createDraft,
  getRequest,
  logReply,
  saveRequest,
  sendEmail,
  setFollowUpDone,
  startSequence,
  LogReplyInput,
} from "./index";

const WS = "00000000-0000-0000-0000-0000000000a1";
const ctx: AuthContext = { userId: "u1", email: "u1@x.test", workspaceId: WS, role: "member", teams: ["sales"] };
const other: AuthContext = { ...ctx, userId: "u9", workspaceId: "00000000-0000-0000-0000-0000000000b2" };
const fields = {
  need: "Sandbox access for card issuing",
  why: "",
  market: "India",
  product: "Cards",
  capability: "issuing",
  requestType: "technical_partnership" as const,
  companies: [{ name: "NPCI" }],
  desiredNextStep: "",
};
const contact: Contact = {
  id: "c1",
  fullName: null,
  designation: "Head of Issuing",
  organization: "NPCI",
  orgRoles: ["network"],
  market: "India",
  capabilities: ["issuing"],
  linkedinUrl: null,
  evidence: [],
  verification: "role_level_only",
  source: "seeded_directory",
  synthetic: true,
};
const EMPTY = { list: async () => [], get: async () => null, content: async () => null };
let dir: string;
let repo: FileRepo;

async function sent() {
  const req = await saveRequest(ctx, {
    fields,
    stage: "researching",
    selectedContact: contact,
    selectedContactId: "c1",
  });
  const draft = await createDraft(ctx, {
    requestId: req.id,
    contactId: "c1",
    senderName: "Sam",
    desiredNextStep: "a call",
    channel: "email",
  });
  await sendEmail(ctx, {
    draftId: draft.id,
    to: "a@b.test",
    mailboxId: "mb",
    subject: "Hi",
    body: "Body",
    attachmentAssetIds: [],
    idempotencyKey: "key-12345678",
  });
  return { req, draft };
}

describe("replies and follow-up sequences", () => {
  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "replies-"));
    repo = new FileRepo(dir);
    setRepoForTests(repo);
    setMailProviderForTests({ id: "test_sink", send: async () => ({ providerMessageId: "pm", accepted: true }) });
    setAssetCatalog(EMPTY);
  });
  afterEach(() => {
    setRepoForTests(null);
    setMailProviderForTests(null);
    rmSync(dir, { recursive: true, force: true });
  });

  it("starts the default three-step sequence after a send, ordered by due date", async () => {
    const { req, draft } = await sent();
    const tasks = await startSequence(ctx, { messageId: draft.id });
    expect(tasks).toHaveLength(3);
    expect(tasks.map((t) => t.dueAt)).toEqual([...tasks.map((t) => t.dueAt)].sort());
    const d = await getRequest(ctx, req.id);
    expect(d?.followUps).toHaveLength(4); // the send's own reminder plus three steps
    await expect(startSequence(ctx, { messageId: draft.id })).rejects.toMatchObject({ code: "conflict" });
  });

  it("refuses a sequence on an unsent draft or another workspace's message", async () => {
    const req = await saveRequest(ctx, {
      fields,
      stage: "researching",
      selectedContact: contact,
      selectedContactId: "c1",
    });
    const draft = await createDraft(ctx, {
      requestId: req.id,
      contactId: "c1",
      senderName: "Sam",
      desiredNextStep: "a call",
      channel: "email",
    });
    await expect(startSequence(ctx, { messageId: draft.id })).rejects.toMatchObject({ code: "validation" });
    const s = await sent();
    await expect(startSequence(other, { messageId: s.draft.id })).rejects.toMatchObject({ code: "not_found" });
  });

  it("a real reply closes every open follow-up and blocks new sequences", async () => {
    const { req, draft } = await sent();
    await startSequence(ctx, { messageId: draft.id });
    const r = await logReply(
      ctx,
      LogReplyInput.parse({ requestId: req.id, messageId: draft.id, outcome: "interested" }),
    );
    expect(r.closedFollowUps).toBe(4);
    const d = await getRequest(ctx, req.id);
    expect(d?.followUps.every((t) => t.done)).toBe(true);
    expect(d?.replies).toHaveLength(1);
    await expect(startSequence(ctx, { messageId: draft.id })).rejects.toMatchObject({ code: "conflict" });
    expect((await repo.listAudit(WS)).some((a) => a.action === "reply.log")).toBe(true);
  });

  it("an out-of-office reply keeps the sequence running", async () => {
    const { req, draft } = await sent();
    const r = await logReply(ctx, LogReplyInput.parse({ requestId: req.id, outcome: "out_of_office" }));
    expect(r.closedFollowUps).toBe(0);
    expect((await startSequence(ctx, { messageId: draft.id })).length).toBe(3);
  });

  it("scopes replies and follow-ups to the workspace", async () => {
    const { req } = await sent();
    await expect(logReply(other, LogReplyInput.parse({ requestId: req.id, outcome: "other" }))).rejects.toMatchObject({
      code: "not_found",
    });
    const [task] = (await getRequest(ctx, req.id))!.followUps;
    await expect(setFollowUpDone(other, task.id, true)).rejects.toMatchObject({ code: "not_found" });
    expect((await setFollowUpDone(ctx, task.id, true)).done).toBe(true);
  });

  it("validates reply input", () => {
    expect(LogReplyInput.safeParse({ requestId: "x", outcome: "interested" }).success).toBe(false);
    expect(
      LogReplyInput.safeParse({ requestId: "11111111-1111-4111-8111-111111111111", outcome: "maybe" }).success,
    ).toBe(false);
    expect(
      LogReplyInput.safeParse({ requestId: "11111111-1111-4111-8111-111111111111", outcome: "interested" }).success,
    ).toBe(true);
  });
});
