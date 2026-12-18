import { expect, test } from "@playwright/test";
import { loginAs } from "../helpers/e2e";

test("nav is Home / Library / Outreach plus Settings; test mode badge shows", async ({ page, context, baseURL }) => {
  await loginAs(context, "product", baseURL);
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Primary" });
  await expect(nav.getByRole("link")).toHaveText(["Home", "Library", "Outreach", "Contacts", "Settings (Admin)"]);
  await expect(page.getByTestId("mode-badge")).toHaveText("Test mode: email goes to a test sink");
  await expect(page).toHaveTitle("Hercules");
});

test("Leadership Vault tab only for leadership", async ({ page, context, baseURL }) => {
  await loginAs(context, "regular", baseURL);
  await page.goto("/library/product");
  const tabs = page.getByRole("navigation", { name: "Library sections" });
  await expect(tabs.getByRole("link", { name: "Ask Hercules" })).toBeVisible();
  await expect(tabs.getByRole("link", { name: "Leadership Vault" })).toHaveCount(0);
  await loginAs(context, "leadership", baseURL);
  await page.goto("/library/product");
  await expect(tabs.getByRole("link", { name: "Leadership Vault" })).toBeVisible();
});

test("home request box prefills the new request and runs extraction", async ({ page, context, baseURL }) => {
  await loginAs(context, "product", baseURL);
  await page.goto("/");
  await page.getByLabel(/who do you need to reach/i).fill("Issuing APIs and sandbox for commercial cards in India");
  await page.getByRole("button", { name: "Find the right people" }).click();
  await expect(page).toHaveURL(/\/requests\/new\?q=/);
  await expect(page.getByLabel("What do you need?")).toHaveValue(/Issuing APIs and sandbox/);
  await expect(page.getByRole("button", { name: "Find contacts" })).toBeVisible();
});

test("old routes still work", async ({ page, context, baseURL }) => {
  await loginAs(context, "product", baseURL);
  for (const path of ["/library", "/ask", "/builder", "/requests", "/admin"]) {
    const res = await page.goto(path);
    expect(res?.status()).toBeLessThan(400);
  }
});
