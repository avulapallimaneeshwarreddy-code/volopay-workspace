import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { AddressInfo } from "node:net";
import { SMTPServer } from "smtp-server";
import type { AuthContext, Contact } from "@/contracts";
import { FileRepo } from "../file-repo";
import { setRepoForTests } from "../repo";
import { setAssetCatalog } from "../assets";
import { createDraft, saveRequest, sendEmail } from "../index";
import { setMailProviderForTests } from "./index";
import { assertRecipientAllowed, reserveSendSlot, resetRateLimitForTests } from "./safety";
import { getMailStatus } from "./status";
import { smtpResponseId } from "./smtp";

const ctx: AuthContext = {
  userId: "u1",
  email: "u1@x.test",
  workspaceId: "00000000-0000-0000-0000-0000000000a1",
  role: "member",
  teams: ["sales"],
};
const contact: Contact = {
  id: "c1",
  fullName: null,
  designation: "Head",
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
const PASS = "app-password-for-tests";

interface Fake {
  server: SMTPServer;
  port: number;
  received: string[];
  mode: { dropAfterData: boolean };
}
async function startServer(): Promise<Fake> {
  const received: string[] = [];
  const mode = { dropAfterData: false };
  const server: SMTPServer = new SMTPServer({
    authOptional: false,
    allowInsecureAuth: true,
    disabledCommands: ["STARTTLS"],
    onAuth(auth, _s, cb) {
      if (auth.username === "tester@gmail.test" && auth.password === PASS) return cb(null, { user: auth.username });
      cb(new Error("Invalid login"));
    },
    onData(stream, _s, cb) {
      const chunks: Buffer[] = [];
      stream.on("data", (c: Buffer) => chunks.push(c));
      stream.on("end", () => {
        received.push(Buffer.concat(chunks).toString("utf8"));
        if (mode.dropAfterData) {
          for (const c of (server as unknown as { connections: Set<{ _socket: { destroy(): void } }> }).connections)
            c._socket.destroy();
          return;
        }
        cb(null);
      });
    },
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  return { server, port: (server.server.address() as AddressInfo).port, received, mode };
}

let dir: string;
let fake: Fake;
const sendIn = (draftId: string, key: string, extra = {}) => ({
  draftId,
  to: "friend@allowed.test",
  mailboxId: "mb",
  subject: "Hello",
  body: "Body text",
  attachmentAssetIds: [],
  idempotencyKey: key,
  ...extra,
});
async function newDraft() {
  const req = await saveRequest(ctx, {
    fields: {
      need: "Sandbox access",
      why: "",
      market: "India",
      product: "Cards",
      capability: "issuing",
      requestType: "technical_partnership",
      companies: [{ name: "NPCI" }],
      desiredNextStep: "",
    },
    stage: "researching",
    selectedContact: contact,
    selectedContactId: "c1",
  });
  return createDraft(ctx, {
    requestId: req.id,
    contactId: "c1",
    senderName: "Sam",
    desiredNextStep: "a call",
    channel: "email",
  });
}

beforeEach(async () => {
  dir = mkdtempSync(path.join(tmpdir(), "smtp-"));
  process.env.OUTREACH_DATA_DIR = dir;
  setRepoForTests(new FileRepo(dir));
  setMailProviderForTests(null);
  setAssetCatalog(null);
  resetRateLimitForTests();
  fake = await startServer();
  vi.stubEnv("MAIL_PROVIDER", "smtp");
  vi.stubEnv("SMTP_HOST", "127.0.0.1");
  vi.stubEnv("SMTP_PORT", String(fake.port));
  vi.stubEnv("SMTP_USER", "tester@gmail.test");
  vi.stubEnv("SMTP_PASS", PASS);
  vi.stubEnv("MAIL_FROM", "tester@gmail.test");
  vi.stubEnv("MAIL_FOOTER", "Reply STOP to opt out. Volopay, Singapore");
  vi.stubEnv("MAIL_REPLY_TO", "replies@gmail.test");
});
afterEach(async () => {
  vi.unstubAllEnvs();
  setRepoForTests(null);
  await new Promise((r) => fake.server.close(() => r(null)));
  rmSync(dir, { recursive: true, force: true });
});

describe("smtp provider against a local SMTP server", () => {
  it("double-click with the same idempotency key delivers exactly one message", async () => {
    const draft = await newDraft();
    const [a, b] = await Promise.all([
      sendEmail(ctx, sendIn(draft.id, "dbl-click-0001")),
      sendEmail(ctx, sendIn(draft.id, "dbl-click-0001")),
    ]);
    const c = await sendEmail(ctx, sendIn(draft.id, "dbl-click-0001"));
    expect(fake.received).toHaveLength(1);
    expect(a.state).toBe("sent");
    expect(a.providerMessageId).toBeTruthy();
    expect(b.messageId).toBe(a.messageId);
    expect(c).toMatchObject({ duplicate: true, state: "sent" });
    const raw = fake.received[0];
    expect(raw).toMatch(/^From: .*tester@gmail\.test/im);
    expect(raw).toMatch(/^Reply-To: replies@gmail\.test/im);
    expect(raw).toMatch(/X-Idempotency-Key: dbl-click-0001/i);
    expect(raw).toContain("Reply STOP to opt out");
  });

  it("delivers an approved attachment intact", async () => {
    const bytes = Buffer.from(Array.from({ length: 5000 }, (_, i) => (i * 7) % 256));
    const id = "11111111-1111-4111-8111-111111111111";
    setAssetCatalog({
      list: async () => [],
      get: async () => ({
        id,
        title: "Deck",
        library: "product",
        owner: "p",
        fileType: "pdf",
        product: "Cards",
        publishState: "live",
        revision: 1,
        tags: [],
        approvedForExternal: true,
        restricted: false,
      }),
      content: async () => ({ filename: "deck.pdf", content: new Uint8Array(bytes), contentType: "application/pdf" }),
    });
    const draft = await newDraft();
    const r = await sendEmail(ctx, sendIn(draft.id, "attach-key-001", { attachmentAssetIds: [id] }));
    expect(r.state).toBe("sent");
    const raw = fake.received[0].replace(/\r\n/g, "\n");
    const part =
      /Content-Type: application\/pdf[\s\S]*?Content-Transfer-Encoding: base64[\s\S]*?\n\n([\s\S]*?)\n--/.exec(raw);
    expect(part).toBeTruthy();
    expect(raw).toContain("deck.pdf");
    expect(Buffer.from(part![1].replace(/\s+/g, ""), "base64").equals(bytes)).toBe(true);
  });

  it("auth failure => failed (definite), nothing delivered, retry with a new key is possible", async () => {
    vi.stubEnv("SMTP_PASS", "wrong-password");
    const draft = await newDraft();
    const r = await sendEmail(ctx, sendIn(draft.id, "auth-fail-0001"));
    expect(r).toMatchObject({ state: "failed", providerAccepted: false });
    expect(fake.received).toHaveLength(0);
    vi.stubEnv("SMTP_PASS", PASS);
    expect((await sendEmail(ctx, sendIn(draft.id, "auth-fail-0002"))).state).toBe("sent");
  });

  it("connection drop after DATA => send_uncertain and never silently retried", async () => {
    fake.mode.dropAfterData = true;
    const draft = await newDraft();
    const r = await sendEmail(ctx, sendIn(draft.id, "drop-key-00001"));
    expect(r.state).toBe("send_uncertain");
    expect(fake.received).toHaveLength(1);
    const again = await sendEmail(ctx, sendIn(draft.id, "drop-key-00001"));
    expect(again).toMatchObject({ state: "send_uncertain", duplicate: true });
    await expect(sendEmail(ctx, sendIn(draft.id, "drop-key-00002"))).rejects.toMatchObject({ code: "conflict" });
    expect(fake.received).toHaveLength(1);
  });

  it("recipient allowlist rejects other domains before anything is sent", async () => {
    vi.stubEnv("MAIL_ALLOWED_RECIPIENT_DOMAINS", "allowed.test, Other.test");
    const draft = await newDraft();
    await expect(sendEmail(ctx, sendIn(draft.id, "allow-key-0001", { to: "x@evil.test" }))).rejects.toThrow(
      /not in MAIL_ALLOWED_RECIPIENT_DOMAINS/,
    );
    expect(fake.received).toHaveLength(0);
    expect((await sendEmail(ctx, sendIn(draft.id, "allow-key-0002"))).state).toBe("sent");
    expect(() => assertRecipientAllowed("a@sub.allowed.test", ["allowed.test"])).toThrow();
  });

  it("per-user hourly rate limit is enforced server side", async () => {
    vi.stubEnv("MAIL_MAX_PER_HOUR", "2");
    for (const k of ["rate-key-00001", "rate-key-00002"]) {
      const d = await newDraft();
      expect((await sendEmail(ctx, sendIn(d.id, k))).state).toBe("sent");
    }
    const d3 = await newDraft();
    await expect(sendEmail(ctx, sendIn(d3.id, "rate-key-00003"))).rejects.toThrow(/Hourly send limit of 2/);
    expect(fake.received).toHaveLength(2);
    // another user is unaffected
    const other = { ...ctx, userId: "u2" };
    expect(() => reserveSendSlot(other.userId, 2)).not.toThrow();
  });
});

describe("helpers", () => {
  it("rate limit window slides and releases", () => {
    const t = 1_000_000;
    const rel = reserveSendSlot("w", 1, t);
    expect(() => reserveSendSlot("w", 1, t + 1000)).toThrow();
    rel();
    expect(() => reserveSendSlot("w", 1, t + 1000)).not.toThrow();
    expect(() => reserveSendSlot("w", 1, t + 3_600_001 + 1000)).not.toThrow();
  });
  it("parses SMTP response ids", () => {
    expect(smtpResponseId("250 2.0.0 OK  1700000000 abc123.45 - gsmtp")).toBe("abc123.45");
    expect(smtpResponseId("250 OK: message queued as Q12345")).toBe("Q12345");
    expect(smtpResponseId("250 fine")).toBeUndefined();
  });
  it("status exposes no secrets and only a masked sender domain", () => {
    const s = getMailStatus({
      MAIL_PROVIDER: "smtp",
      SMTP_HOST: "h",
      SMTP_USER: "me@gmail.com",
      SMTP_PASS: "secret",
      MAIL_FROM: "Me <me@gmail.com>",
      MAIL_ALLOWED_RECIPIENT_DOMAINS: "a.test",
    });
    expect(s).toEqual({ provider: "smtp", from: "***@gmail.com", allowlistActive: true, ready: true });
    expect(JSON.stringify(s)).not.toContain("secret");
    expect(getMailStatus({ MAIL_PROVIDER: "smtp" }).ready).toBe(false);
  });
});

describe("connection refused", () => {
  it("is a definite failure (nothing could have been sent)", async () => {
    await new Promise((r) => fake.server.close(() => r(null)));
    const draft = await newDraft();
    const r = await sendEmail(ctx, sendIn(draft.id, "refused-key-01"));
    expect(r.state).toBe("failed");
    fake.server = new SMTPServer({}); // afterEach closes it
    await new Promise<void>((r2) => fake.server.listen(0, "127.0.0.1", r2));
  });
});
