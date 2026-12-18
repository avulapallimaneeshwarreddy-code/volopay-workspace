import { expect, test } from "@playwright/test";
import { loginAs } from "../helpers/e2e";

// Selectors are label/role based; frontend must expose: a "Need" field, an objective control
// (radio/select labelled "Objective"), a "Rank contacts" button and rows with data-testid="contact-row".
async function rank(page: import("@playwright/test").Page, objective: RegExp) {
  await page.goto("/requests/new");
  await page.getByLabel(/need/i).first().fill("Issuing APIs and sandbox for commercial cards");
  const obj = page.getByLabel(objective);
  if ((await obj.count()) && (await obj.first().getAttribute("type")) === "radio") await obj.first().check();
  else await page.getByRole("radio", { name: objective }).check();
  await page.getByRole("button", { name: /rank|find contacts|search/i }).click();
  const rows = page.getByTestId("contact-row");
  await expect(rows.first()).toBeVisible();
  return rows;
}

test.beforeEach(async ({ context, baseURL }) => loginAs(context, "product", baseURL));

test("objective toggle reorders contacts, with sources and LinkedIn links", async ({ page }) => {
  let rows = await rank(page, /issuing apis/i);
  await expect(rows.first()).toContainText(/pine labs/i);
  await expect(
    rows
      .first()
      .getByRole("link", { name: /source|evidence|press|company/i })
      .first(),
  ).toBeVisible();
  const li = rows.first().locator('a[href*="linkedin.com"]');
  if (await li.count()) await expect(li.first()).toHaveAttribute("href", /^https:\/\/([a-z]+\.)?linkedin\.com\//);

  await page.getByRole("radio", { name: /network route/i }).check();
  await page.getByRole("button", { name: /rank|find contacts|search/i }).click();
  rows = page.getByTestId("contact-row");
  await expect(rows.first()).toContainText(/visa|npci/i);
  await expect(rows.first()).not.toContainText(/pine labs/i);
});
