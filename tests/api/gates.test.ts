/* eslint-disable @typescript-eslint/no-explicit-any -- loosely typed API envelopes in black-box tests */
import { beforeAll, describe, expect, it } from "vitest";
import JSZip from "jszip";
import { BASE_URL, call, callJson, listAssets } from "../helpers/api";
import { ISSUING_REQUEST, NETWORK_REQUEST, readOutbox } from "../helpers/shared";

async function reachable() {
  try {
    await fetch(BASE_URL + "/login", { redirect: "manual", signal: AbortSignal.timeout(3000) });
    return true;
  } catch {
    return false;
  }
}
const up = await reachable();
const d = describe.skipIf(!up);
if (!up)
  console.warn(`[tests/api] SKIPPED: no server at ${BASE_URL} (start with AUTH_MODE=fixture MAIL_PROVIDER=test_sink)`);

const orgOf = (r: any) => String(r.contact.organization);

d("auth and validation", () => {
  const routes: [string, string][] = [
    ["GET", "/api/requests"],
    ["POST", "/api/requests"],
    ["POST", "/api/contacts/rank"],
    ["POST", "/api/outreach/draft"],
    ["POST", "/api/outreach/send"],
    ["GET", "/api/assets"],
    ["POST", "/api/ask"],
    ["POST", "/api/exports"],
  ];
  for (const [method, path] of routes) {
    it(`${method} ${path} => 401 unauthenticated`, async () => {
      const { status, json } = await callJson(path, { method, json: method === "POST" ? {} : undefined });
      expect(status).toBe(401);
      expect(json).toMatchObject({ ok: false, error: { code: "unauthenticated" } });
    });
  }
  it("unknown fixture user is unauthenticated", async () => {
    const res = await call("/api/assets", { headers: { cookie: "fixture_user=mallory" } });
    expect(res.status).toBe(401);
  });
  const bad: [string, unknown][] = [
    ["/api/contacts/rank", { need: "" }],
    ["/api/requests", { fields: { need: "x" } }],
    ["/api/outreach/draft", { requestId: "not-a-uuid" }],
    ["/api/outreach/send", { draftId: "nope", to: "not-email" }],
    ["/api/ask", { question: "?" }],
    ["/api/exports", { assetIds: [] }],
  ];
  for (const [path, json] of bad) {
    it(`POST ${path} invalid body => 400 validation`, async () => {
      const { status, json: body } = await callJson(path, { user: "product", json });
      expect(status).toBe(400);
      expect(body).toMatchObject({ ok: false, error: { code: "validation" } });
    });
  }
});

d("ranking reorders with objective", () => {
  it("issuing_apis_sandbox puts Pine Labs first; network_route puts Visa/NPCI first", async () => {
    const a = await callJson("/api/contacts/rank", { user: "product", json: ISSUING_REQUEST });
    expect(a.status).toBe(200);
    const issuing = a.json.data.contacts as any[];
    expect(orgOf(issuing[0])).toMatch(/pine labs/i);
    const b = await callJson("/api/contacts/rank", { user: "product", json: NETWORK_REQUEST });
    const network = b.json.data.contacts as any[];
    expect(orgOf(network[0])).toMatch(/visa|npci/i);
    expect(orgOf(issuing[0])).not.toBe(orgOf(network[0]));
    expect(a.json.data.providerLabel).toBeTruthy();
  });
  it("every ranked contact has sources; LinkedIn URLs are never invented", async () => {
    const { json } = await callJson("/api/contacts/rank", { user: "product", json: ISSUING_REQUEST });
    for (const r of json.data.contacts as any[]) {
      const c = r.contact;
      expect(c.evidence.length + (c.verification === "role_level_only" ? 1 : 0)).toBeGreaterThan(0);
      if (c.linkedinUrl) {
        expect(c.linkedinUrl).toMatch(/^https:\/\/([a-z]+\.)?linkedin\.com\//);
        expect(c.verification).not.toBe("role_level_only");
      }
      if (c.fullName === null) expect(c.linkedinUrl).toBeNull();
    }
  });
});

d("request, draft, send once", () => {
  let requestId: string;
  let draft: any;
  const stamp = Date.now();
  it("saves a request and reloads it with next action", async () => {
    const save = await callJson("/api/requests", {
      user: "product",
      json: {
        fields: ISSUING_REQUEST,
        stage: "contact_selected",
        selectedContactId: "x",
        nextAction: `Follow up ${stamp}`,
        nextActionDue: "2026-12-31",
      },
    });
    expect(save.status).toBeLessThan(300);
    requestId = save.json.data.id ?? save.json.data.request?.id;
    expect(requestId).toMatch(/[0-9a-f-]{36}/);
    const got = await callJson(`/api/requests/${requestId}`, { user: "product" });
    expect(JSON.stringify(got.json.data)).toContain(`Follow up ${stamp}`);
  });
  it("another team cannot read the request", async () => {
    const r = await callJson(`/api/requests/${requestId}`, { user: "regular" });
    expect([403, 404]).toContain(r.status);
  });
  it("creates a draft", async () => {
    const ranked = await callJson("/api/contacts/rank", { user: "product", json: ISSUING_REQUEST });
    const contactId = ranked.json.data.contacts[0].contact.id;
    const r = await callJson("/api/outreach/draft", {
      user: "product",
      json: { requestId, contactId, senderName: "Priya Product", desiredNextStep: "Intro call", channel: "email" },
    });
    expect(r.status).toBe(200);
    draft = r.json.data;
    expect(draft.subject).toBeTruthy();
    expect(draft.body).toBeTruthy();
  });
  it("sends once: duplicate idempotencyKey => one delivery", async () => {
    const before = readOutbox().length;
    const input = {
      draftId: draft.id,
      to: "partner@example.test",
      mailboxId: "default",
      subject: `QA ${stamp}`,
      body: "Hello from QA",
      attachmentAssetIds: [],
      idempotencyKey: `qa-key-${stamp}`,
    };
    const [x, y] = await Promise.all([
      callJson("/api/outreach/send", { user: "product", json: input }),
      callJson("/api/outreach/send", { user: "product", json: input }),
    ]);
    expect(x.status).toBeLessThan(300);
    expect(y.status).toBeLessThan(300);
    expect(x.json.data.messageId).toBe(y.json.data.messageId);
    expect([x.json.data.duplicate, y.json.data.duplicate].filter(Boolean).length).toBe(1);
    const after = readOutbox().filter((m) => JSON.stringify(m).includes(`QA ${stamp}`));
    expect(after).toHaveLength(1);
    expect(readOutbox().length - before).toBe(1);
  });
  it("different user cannot send someone else's draft", async () => {
    const r = await callJson("/api/outreach/send", {
      user: "regular",
      json: {
        draftId: draft.id,
        to: "a@example.test",
        mailboxId: "default",
        subject: "s",
        body: "b",
        idempotencyKey: `other-${stamp}`,
      },
    });
    expect([403, 404]).toContain(r.status);
  });
});

d("knowledge: ask and access", () => {
  let leadershipAsset: any;
  beforeAll(async () => {
    leadershipAsset = (await listAssets("leadership")).find((a) => a.library === "leadership");
  });
  it("product user gets a cited answer", async () => {
    const { status, json } = await callJson("/api/ask", {
      user: "product",
      json: { question: "What is the card controls roadmap status?" },
    });
    expect(status).toBe(200);
    expect(["supported", "partial", "conflicting"]).toContain(json.data.evidence);
    expect(json.data.citations.length).toBeGreaterThan(0);
    for (const c of json.data.citations) expect(c.assetId && c.title && c.excerpt).toBeTruthy();
  });
  it("leadership file exists for leadership user", () => {
    expect(leadershipAsset, "seed must include a leadership-library asset").toBeTruthy();
  });
  it("regular user cannot list the leadership file", async () => {
    const ids = (await listAssets("regular")).map((a) => a.id);
    expect(ids).not.toContain(leadershipAsset.id);
    expect((await listAssets("regular")).every((a) => a.library !== "leadership" && !a.restricted)).toBe(true);
  });
  it("regular user download => 404 (existence hidden)", async () => {
    const res = await call(`/api/assets/${leadershipAsset.id}/download`, { user: "regular" });
    expect([403, 404]).toContain(res.status);
    expect(res.headers.get("content-type") ?? "").not.toMatch(/presentation|octet-stream|pdf/);
  });
  it("regular user ask never cites or leaks the leadership file", async () => {
    const { json } = await callJson("/api/ask", {
      user: "regular",
      json: { question: `Summarise ${leadershipAsset.title}`, library: "leadership" },
    });
    const text = JSON.stringify(json);
    expect((json?.data?.citations ?? []).map((c: any) => c.assetId)).not.toContain(leadershipAsset.id);
    expect(text).not.toContain(leadershipAsset.title);
  });
  it("regular user cannot export it", async () => {
    const { status, json } = await callJson("/api/exports", {
      user: "regular",
      json: { audience: "Board", purpose: "Strategy", assetIds: [leadershipAsset.id], format: "pptx" },
    });
    expect([403, 404]).toContain(status);
    expect(json.ok).toBe(false);
  });
});

d("leadership pptx export", () => {
  it("is a valid zip with editable slide text and speaker notes", async () => {
    const assets = await listAssets("leadership");
    const src = assets.find((a) => a.library === "leadership") ?? assets[0];
    const r = await callJson("/api/exports", {
      user: "leadership",
      json: { audience: "Board", purpose: "Quarterly strategy", assetIds: [src.id], format: "pptx" },
    });
    expect(r.status).toBe(200);
    const art = r.json.data;
    expect(art.format).toBe("pptx");
    if (src.library === "leadership") expect(art.restrictedBy).toContain("leadership");
    const url = art.downloadUrl.startsWith("http") ? art.downloadUrl : BASE_URL + art.downloadUrl;
    const dl = await fetch(url, { headers: { cookie: "fixture_user=leadership" }, redirect: "follow" });
    expect(dl.status).toBe(200);
    const buf = Buffer.from(await dl.arrayBuffer());
    expect(buf.subarray(0, 2).toString()).toBe("PK");
    const zip = await JSZip.loadAsync(buf);
    const names = Object.keys(zip.files);
    expect(names).toContain("[Content_Types].xml");
    const slides = names.filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n));
    expect(slides.length).toBeGreaterThan(0);
    const slideXml = await zip.file(slides[0])!.async("string");
    expect(slideXml).toMatch(/<a:t>[^<]+<\/a:t>/); // editable text runs, not an image
    expect(names.some((n) => /^ppt\/media\/.*\.(png|jpe?g)$/.test(n) && slides.length === 0)).toBe(false);
    const notes = names.filter((n) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(n));
    expect(notes.length).toBeGreaterThan(0);
    expect(await zip.file(notes[0])!.async("string")).toMatch(/<a:t>[^<]+<\/a:t>/);
  });
  it("the same artifact is not downloadable by a regular user", async () => {
    const assets = await listAssets("leadership");
    const src = assets.find((a) => a.library === "leadership");
    const r = await callJson("/api/exports", {
      user: "leadership",
      json: { audience: "B", purpose: "P", assetIds: [src.id] },
    });
    const url = r.json.data.downloadUrl;
    const dl = await call(url.startsWith("http") ? new URL(url).pathname + new URL(url).search : url, {
      user: "regular",
    });
    expect([401, 403, 404]).toContain(dl.status);
  });
});
