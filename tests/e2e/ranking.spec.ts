import { expect, test } from "@playwright/test";
import { loginAs } from "../helpers/e2e";

// Selectors are label/role based; frontend must expose: a "Need" field, an objective control
// (radio/select labelled "Objective"), a "Rank contacts" button and rows with data-testid="contact-row".
async function rank(page: import("@playwright/test").Page, objective: RegExp) {
  await page.goto("/requests/new");
  await page
    .getByLabel("What do you need?")
    .fill("Explore issuing and processing for virtual commercial cards in India");
  await page.getByRole("button", { name: "Extract fields" }).click();
  await page.getByText("Edit details (optional)").click();
  await page.getByRole("radio", { name: objective }).check({ force: true });
  await page.getByRole("button", { name: "Find contacts" }).click();
  const rows = page.getByTestId("contact-row");
  await expect(rows.first()).toBeVisible();
  return rows;
}

test.beforeEach(async ({ context, baseURL }) => loginAs(context, "product", baseURL));

test("objective toggle reorders contacts, with sources and LinkedIn links", async ({ page }) => {
  let rows = await rank(page, /issuing apis/i);
  await expect(rows.first()).toContainText(/pine labs/i);
  await expect(rows.first().locator('a[href^="http"]').first()).toBeVisible();
  const li = rows.first().locator('a[href*="linkedin.com"]');
  if (await li.count()) await expect(li.first()).toHaveAttribute("href", /^https:\/\/([a-z]+\.)?linkedin\.com\//);

  await page.getByRole("radio", { name: /network route/i }).check({ force: true });
  await page.getByRole("button", { name: "Find contacts" }).click();
  rows = page.getByTestId("contact-row");
  await expect(rows.first()).toContainText(/visa|npci/i);
  await expect(rows.first()).not.toContainText(/pine labs/i);
});
