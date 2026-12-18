import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { generateKeyPairSync, createVerify } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { AuthContext } from "@/contracts";
import { listAssets } from "@/features/knowledge";
import { signAssertion, readServiceAccount } from "./auth";
import { createFixtureClient } from "./fixture";
import { folderIdOf, driveClient, runImport } from "./index";
import { classifyPath } from "./policy";

const ctx: AuthContext = {
  userId: "00000000-0000-0000-0000-000000000003",
  email: "admin@volopay.test",
  workspaceId: "00000000-0000-0000-0000-0000000000a1",
  role: "admin",
  teams: ["product", "partnerships"],
};
let dir: string;
const prev = { ...process.env };

describe("drive import", () => {
  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "drive-"));
    process.env.AUTH_MODE = "fixture";
    process.env.KNOWLEDGE_DATA_DIR = dir;
  });
  afterEach(() => {
    process.env = { ...prev };
    rmSync(dir, { recursive: true, force: true });
  });

  it("keeps only partnership and product collateral", () => {
    expect(classifyPath(["Shared", "Partnerships", "Guide"])).toEqual({ library: "partnerships" });
    expect(classifyPath(["Shared", "Product", "Partner kits", "Deck"])).toEqual({ library: "partnerships" });
    expect(classifyPath(["Shared", "Product", "Overview"])).toEqual({ library: "product" });
    expect(classifyPath(["Shared", "Product", "Hiring", "JD"])).toHaveProperty("skip");
    expect(classifyPath(["Partnerships", "Partner performance review"])).toHaveProperty("skip");
    expect(classifyPath(["Shared", "Meeting notes", "Product sync"])).toHaveProperty("skip");
    expect(classifyPath(["Shared", "Finance", "Budget"])).toHaveProperty("skip");
    expect(classifyPath(["Partnerships", "Partner onboarding"])).toEqual({ library: "partnerships" });
  });

  it("previews without writing, then imports as planned and skips repeats", async () => {
    const client = createFixtureClient();
    const plan = await runImport(ctx, client, ["sample-root"], true);
    const imp = plan.files.filter((f) => f.action === "import").map((f) => f.name);
    expect(imp.sort()).toEqual(
      ["Sample co-marketing checklist.md", "Sample cards feature overview", "Sample partner onboarding guide"].sort(),
    );
    const reasons = Object.fromEntries(plan.files.map((f) => [f.name, f.reason]));
    expect(reasons["Sample interview scorecard"]).toMatch(/excluded/);
    expect(reasons["Partner performance review Q3"]).toMatch(/excluded/);
    expect(reasons["Logo pack.zip"]).toMatch(/unsupported/);
    expect(reasons["Roadmap sheet"]).toMatch(/cannot be exported/);
    expect(plan.imported).toBe(0);

    const run = await runImport(ctx, client, ["sample-root"], false);
    expect(run.imported).toBe(3);
    const assets = await listAssets(ctx, { q: "drive-import" });
    expect(assets.ok && assets.data.every((a) => a.publishState === "planned" && !a.approvedForExternal)).toBe(true);

    const again = await runImport(ctx, client, ["sample-root"], false);
    expect(again.imported).toBe(0);
    expect(again.files.filter((f) => f.reason === "already imported")).toHaveLength(3);
  });

  it("skips libraries the importer is not in", async () => {
    const plan = await runImport({ ...ctx, teams: ["product"] }, createFixtureClient(), ["sample-root"], true);
    expect(plan.files.find((f) => f.name === "Sample partner onboarding guide")?.reason).toMatch(
      /not in the partnerships team/,
    );
  });

  it("parses folder ids and links", () => {
    expect(folderIdOf("https://drive.google.com/drive/folders/1AbC_def-123?usp=sharing")).toBe("1AbC_def-123");
    expect(folderIdOf("1AbC_def-123")).toBe("1AbC_def-123");
    expect(folderIdOf("x'; drop")).toBeNull();
  });

  it("is not configured without a service account outside fixture mode", () => {
    expect(driveClient({ AUTH_MODE: "supabase" })).toBeNull();
    expect(readServiceAccount({ GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON: "not json" })).toBeNull();
  });

  it("signs a verifiable RS256 assertion", () => {
    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const sa = {
      client_email: "svc@example.iam.gserviceaccount.com",
      private_key: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    };
    const jwt = signAssertion(sa, 1_000);
    const [h, c, s] = jwt.split(".");
    expect(createVerify("RSA-SHA256").update(`${h}.${c}`).verify(publicKey, Buffer.from(s, "base64url"))).toBe(true);
    expect(JSON.parse(Buffer.from(c, "base64url").toString())).toMatchObject({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/drive.readonly",
      exp: 4_600,
    });
  });
});
