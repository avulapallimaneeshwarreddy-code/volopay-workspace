import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loginAs } from "../helpers/e2e";

test.beforeEach(async ({ context, baseURL }) => loginAs(context, "product", baseURL));

test("home has one request box with Go and a mic button", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("textbox")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Go", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /voice input/i })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Quick links" })).toHaveCount(0);
});

test("direct login rejects non-work emails and never leaks details", async ({ request }) => {
  for (const email of ["someone@gmail.com", "x@volopay.co.evil.com", "", "not-an-email"]) {
    const res = await request.post("/api/auth/direct", { data: { email } });
    expect(res.status()).toBe(400);
    expect((await res.json()).ok).toBe(false);
  }
  const bad = await request.post("/api/auth/direct", { data: "not json", headers: { "content-type": "text/plain" } });
  expect(bad.status()).toBe(400);
});

test("Ask answers with citations; a citation has a link or file name", async ({ page }) => {
  await page.goto("/ask");
  await page.getByLabel("Ask a question").fill("What does Volopay offer for cards?");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Answer" })).toBeVisible();
  await expect(page.getByText(/Evidence:/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Citations" })).toBeVisible();
  const cite = page.getByRole("heading", { name: "Citations" }).locator("xpath=following-sibling::*[1]");
  await expect(cite).not.toBeEmpty();
});

test("AI deck request returns a file whose slides have text", async ({ context }) => {
  const request = context.request;
  const res = await request.post("/api/exports/ai", { data: { request: "Cards overview deck for a partner" } });
  expect(res.status()).toBeLessThan(500);
  const j = await res.json();
  test.skip(!j.ok && j.error?.code === "not_found", "no matching Library fixtures");
  expect(j.ok).toBe(true);
  const id = j.data.id ?? j.data.artifact?.id;
  const dl = await request.get(`/api/exports/${id}/download`);
  expect(dl.status()).toBe(200);
  const dir = mkdtempSync(join(tmpdir(), "deck-"));
  const file = join(dir, "d.pptx");
  writeFileSync(file, await dl.body());
  const names = execFileSync("unzip", ["-Z1", file])
    .toString()
    .split("\n")
    .filter((n) => /ppt\/slides\/slide\d+\.xml$/.test(n));
  expect(names.length).toBeGreaterThanOrEqual(2);
  for (const n of names) {
    const xml = execFileSync("unzip", ["-p", file, n]).toString();
    const text = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)]
      .map((m) => m[1])
      .join("")
      .trim();
    expect(text.length, `slide ${n} has text`).toBeGreaterThan(5);
  }
});

test("contact cards show LinkedIn, website and public details with sources", async ({ page }) => {
  await page.route("**/api/contacts/rank", async (route) => {
    const res = await route.fetch();
    const body = await res.json();
    const c = body?.data?.contacts?.[0]?.contact;
    if (c) {
      c.website = { url: "https://acme.com", sourceUrl: "https://acme.com/team" };
      c.publicDetails = [{ kind: "email", value: "priya.rao@acme.com", sourceUrl: "https://acme.com/team" }];
    }
    return route.fulfill({ response: res, json: body });
  });
  await page.goto("/requests/new");
  await page.getByLabel("What do you need?").fill("Issuing APIs and sandbox for commercial cards");
  await page.getByRole("button", { name: "Extract fields" }).click();
  await page.getByText("Edit details (optional)").click();
  await page.getByRole("radio", { name: /issuing apis/i }).check({ force: true });
  await page.getByRole("button", { name: "Find contacts" }).click();
  const row = page.getByTestId("contact-row").first();
  const li = row.locator('a[href*="linkedin.com/in/"]').first();
  await expect(li).toBeVisible();
  await expect(li).toHaveAttribute("rel", /noopener/);
  await expect(row.locator('a[href="https://acme.com"]')).toBeVisible();
  await expect(row.getByText("priya.rao@acme.com")).toBeVisible();
  await expect(row.locator('a[href="https://acme.com/team"]').first()).toBeVisible();
});

test("linkedin reply templates: create, save, persist, edit and delete", async ({ page }) => {
  await page.goto("/mail/linkedin");
  await page.getByText("Reply style (optional)").click();
  await expect(page.getByLabel("Template text")).toContainText("STAGES AND WHAT TO DO");
  await page.getByLabel("Template text").fill("Be brief. One line only."); // typing over the default starts a new one
  await page.getByLabel("Template name").fill("Shorter");
  await page.getByRole("button", { name: "Save template" }).click();
  await expect(page.getByText("Saved to your account.")).toBeVisible();
  await page.reload();
  await page.getByText("Reply style (optional)").click();
  const sel = page.getByLabel("Reply template");
  await sel.selectOption({ label: "Shorter" });
  await expect(page.getByLabel("Template text")).toHaveValue("Be brief. One line only.");
  await page.getByLabel("Template text").fill("Two lines max.");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Saved to your account.")).toBeVisible();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Yes, delete" }).click();
  await expect(sel.locator("option", { hasText: "Shorter" })).toHaveCount(0);
});

test("decks: one box and one Create deck button builds a deck", async ({ page }) => {
  await page.goto("/builder");
  await expect(page.getByRole("button", { name: "Create deck" })).toBeDisabled();
  await page
    .getByLabel(/describe what you need/i)
    .fill("partnership pitch deck for accounting firms about AR automation");
  await page.getByRole("button", { name: "Create deck" }).click();
  await expect(page.getByText(/Generated/)).toBeVisible({ timeout: 30000 });
});
