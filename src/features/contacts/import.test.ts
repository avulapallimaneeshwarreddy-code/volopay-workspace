import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FIXTURE_USERS } from "@/lib/auth/fixtures";
import { RequestFieldsSchema, type AuthContext } from "@/contracts";
import { importContacts, rankContacts, seedMode } from "./index";
import { createFileStore } from "./store/file-store";
import { provenanceLabel, SAMPLE_LABEL } from "./labels";

const ctx: AuthContext = FIXTURE_USERS.product;
const other: AuthContext = { ...ctx, workspaceId: "00000000-0000-0000-0000-0000000000b2" };
const HEAD = "name,title,company,linkedin_url,evidence_url,checked_on,market,capabilities\n";
const CSV =
  HEAD +
  "Synthetic Ann,Head of Synthetic Cards,Acme Synthetic,,https://example.com/a,2026-12-18,India,issuing;sandbox\n" +
  ",Role Only Lead,Acme Synthetic,,,,,\n" +
  "Bad Row,Lead,Acme Synthetic,https://evil.example/in/x,,,,\n" +
  "Bad Date,Lead,Acme Synthetic,,https://example.com/a,not-a-date,,\n";
const fields = (o: object) =>
  RequestFieldsSchema.parse({ need: "n", requestType: "technical_partnership", companies: [], ...o });

let dir: string;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "contacts-"));
});
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
  delete process.env.CONTACT_SEED_MODE;
});

describe("import parsing", () => {
  it("accepts valid rows and line-numbers rejections", async () => {
    const r = await importContacts(ctx, CSV, { dryRun: true, store: createFileStore(dir) });
    expect(r.accepted).toHaveLength(2);
    expect(r.rejected.map((x) => x.line)).toEqual([4, 5]);
    expect(r.persisted).toBe(0);
    expect(r.accepted[0].capabilities).toEqual(expect.arrayContaining(["issuing", "sandbox"]));
    expect(r.accepted[0].market).toBe("India");
    expect(r.accepted.every((c) => c.verification !== "verified")).toBe(true);
    expect(r.accepted[1].verification).toBe("role_level_only");
  });
  it("reports missing columns", async () => {
    const r = await importContacts(ctx, "name,title\nA,B\n", { dryRun: true, store: createFileStore(dir) });
    expect(r.accepted).toHaveLength(0);
    expect(r.rejected[0].line).toBe(1);
  });
});

describe("persistence (file mode)", () => {
  it("persists, scopes by workspace, dedupes, deletes", async () => {
    const store = createFileStore(dir);
    const r = await importContacts(ctx, CSV, { store });
    expect(r.persisted).toBe(2);
    expect(await store.list(ctx)).toHaveLength(2);
    expect(await store.list(other)).toHaveLength(0);
    const again = await importContacts(ctx, CSV, { store });
    expect(again.persisted).toBe(0);
    expect(again.rejected.some((x) => /duplicate/.test(x.message))).toBe(true);
    expect(await store.remove(other, r.accepted[0].id)).toBe(false);
    expect(await store.remove(ctx, r.accepted[0].id)).toBe(true);
    expect(await store.list(ctx)).toHaveLength(1);
  });
  it("rankContacts includes persisted contacts, including for unseen companies", async () => {
    const store = createFileStore(dir);
    await importContacts(ctx, CSV, { store });
    process.env.CONTACTS_DATA_DIR = dir;
    process.env.AUTH_MODE = "fixture";
    const res = await rankContacts(
      fields({ objective: "network_route", companies: [{ name: "Acme Synthetic" }, { name: "Visa Inc" }] }),
      undefined,
      {
        ctx,
        now: new Date("2026-12-18"),
      },
    );
    const imported = res.contacts.filter((c) => c.contact.source === "imported_list");
    expect(imported.length).toBe(2);
    expect(res.contacts.some((c) => c.contact.organization === "Visa")).toBe(true);
    expect(res.noResults).toEqual([]);
  });
});

describe("empty state and seed mode", () => {
  it("lists companies with no results", async () => {
    const res = await rankContacts(
      fields({ objective: "network_route", companies: [{ name: "Unknown Corp" }, { name: "RuPay" }] }),
      undefined,
      {
        now: new Date("2026-12-18"),
      },
    );
    expect(res.noResults).toEqual(["Unknown Corp"]);
  });
  it("CONTACT_SEED_MODE=off returns no seeded rows", async () => {
    process.env.CONTACT_SEED_MODE = "off";
    expect(seedMode()).toBe("off");
    const res = await rankContacts(fields({ companies: [{ name: "Pine Labs" }] }));
    expect(res.contacts).toEqual([]);
    expect(res.noResults).toEqual(["Pine Labs"]);
  });
  it("defaults to sample and labels seeded and synthetic rows", async () => {
    expect(seedMode({})).toBe("sample");
    const res = await rankContacts(fields({ companies: [{ name: "Pine Labs" }] }));
    for (const r of res.contacts) {
      const label = provenanceLabel(r.contact);
      expect(label).toBe(r.contact.synthetic ? "Synthetic" : SAMPLE_LABEL);
    }
  });
});
