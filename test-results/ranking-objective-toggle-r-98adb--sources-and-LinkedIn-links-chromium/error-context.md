# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ranking.spec.ts >> objective toggle reorders contacts, with sources and LinkedIn links
- Location: tests/e2e/ranking.spec.ts:21:1

# Error details

```
Test timeout of 60000ms exceeded.
```

```
Error: locator.fill: Test timeout of 60000ms exceeded.
Call log:
  - waiting for getByLabel('What do you need?')

```

# Page snapshot

```yaml
- alert [ref=e1]
```

# Test source

```ts
  1  | import { expect, test } from "@playwright/test";
  2  | import { loginAs } from "../helpers/e2e";
  3  | 
  4  | // Selectors are label/role based; frontend must expose: a "Need" field, an objective control
  5  | // (radio/select labelled "Objective"), a "Rank contacts" button and rows with data-testid="contact-row".
  6  | async function rank(page: import("@playwright/test").Page, objective: RegExp) {
  7  |   await page.goto("/requests/new");
  8  |   await page
  9  |     .getByLabel("What do you need?")
> 10 |     .fill("Explore issuing and processing for virtual commercial cards in India");
     |      ^ Error: locator.fill: Test timeout of 60000ms exceeded.
  11 |   await page.getByRole("button", { name: "Extract fields" }).click();
  12 |   await page.getByRole("radio", { name: objective }).check({ force: true });
  13 |   await page.getByRole("button", { name: "Find contacts" }).click();
  14 |   const rows = page.getByTestId("contact-row");
  15 |   await expect(rows.first()).toBeVisible();
  16 |   return rows;
  17 | }
  18 | 
  19 | test.beforeEach(async ({ context, baseURL }) => loginAs(context, "product", baseURL));
  20 | 
  21 | test("objective toggle reorders contacts, with sources and LinkedIn links", async ({ page }) => {
  22 |   let rows = await rank(page, /issuing apis/i);
  23 |   await expect(rows.first()).toContainText(/pine labs/i);
  24 |   await expect(rows.first().locator('a[href^="http"]').first()).toBeVisible();
  25 |   const li = rows.first().locator('a[href*="linkedin.com"]');
  26 |   if (await li.count()) await expect(li.first()).toHaveAttribute("href", /^https:\/\/([a-z]+\.)?linkedin\.com\//);
  27 | 
  28 |   await page.getByRole("radio", { name: /network route/i }).check({ force: true });
  29 |   await page.getByRole("button", { name: "Find contacts" }).click();
  30 |   rows = page.getByTestId("contact-row");
  31 |   await expect(rows.first()).toContainText(/visa|npci/i);
  32 |   await expect(rows.first()).not.toContainText(/pine labs/i);
  33 | });
  34 | 
```