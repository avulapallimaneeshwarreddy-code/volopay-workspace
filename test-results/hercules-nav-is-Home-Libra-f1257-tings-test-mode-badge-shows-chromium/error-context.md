# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: hercules.spec.ts >> nav is Home / Library / Outreach plus Settings; test mode badge shows
- Location: tests/e2e/hercules.spec.ts:4:1

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: getByRole('navigation', { name: 'Primary' }).first().getByRole('link')
Timeout: 10000ms
- Expected  - 7
+ Received  + 1

- Array [
-   "Home",
-   "Requests",
-   "Mail",
-   "Library",
-   "Settings",
- ]
+ Array []

Call log:
  - Expect "toHaveText" getByRole('navigation', { name: 'Primary' }).first().getByRole('link') with timeout 10000ms
  - waiting for getByRole('navigation', { name: 'Primary' }).first().getByRole('link')
    24 × locator resolved to 0 elements

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - heading "This page couldn’t load" [level=1] [ref=e6]
  - paragraph [ref=e7]: Reload to try again, or go back.
  - generic [ref=e8]:
    - button "Reload" [ref=e10] [cursor=pointer]
    - button "Back" [ref=e11] [cursor=pointer]
```

# Test source

```ts
  1  | import { expect, test } from "@playwright/test";
  2  | import { loginAs } from "../helpers/e2e";
  3  | 
  4  | test("nav is Home / Library / Outreach plus Settings; test mode badge shows", async ({ page, context, baseURL }) => {
  5  |   await loginAs(context, "product", baseURL);
  6  |   await page.goto("/");
  7  |   const nav = page.getByRole("navigation", { name: "Primary" }).first();
> 8  |   await expect(nav.getByRole("link")).toHaveText(["Home", "Requests", "Mail", "Library", "Settings"]);
     |                                       ^ Error: expect(locator).toHaveText(expected) failed
  9  |   await expect(page.getByTestId("mode-badge")).toHaveText("Test mode: email goes to a test sink");
  10 |   await expect(page).toHaveTitle("Hercules");
  11 | });
  12 | 
  13 | test("Leadership Vault tab only for leadership", async ({ page, context, baseURL }) => {
  14 |   await loginAs(context, "regular", baseURL);
  15 |   await page.goto("/library/product");
  16 |   const tabs = page.getByRole("navigation", { name: "Library sections" });
  17 |   await expect(tabs.getByRole("link", { name: "Ask Hercules" })).toBeVisible();
  18 |   await expect(tabs.getByRole("link", { name: "Leadership Vault" })).toHaveCount(0);
  19 |   await loginAs(context, "leadership", baseURL);
  20 |   await page.goto("/library/product");
  21 |   await expect(tabs.getByRole("link", { name: "Leadership Vault" })).toBeVisible();
  22 | });
  23 | 
  24 | test("home request box prefills the new request and runs extraction", async ({ page, context, baseURL }) => {
  25 |   await loginAs(context, "product", baseURL);
  26 |   await page.goto("/");
  27 |   await page.getByLabel("What do you want to do?").fill("Issuing APIs and sandbox for commercial cards in India");
  28 |   await page.getByRole("button", { name: "Go", exact: true }).click();
  29 |   await expect(page).toHaveURL(/\/requests\/new\?q=/);
  30 |   await expect(page.getByLabel("What do you need?")).toHaveValue(/Issuing APIs and sandbox/);
  31 |   await expect(page.getByRole("button", { name: "Find contacts" })).toBeVisible();
  32 | });
  33 | 
  34 | test("old routes still work", async ({ page, context, baseURL }) => {
  35 |   await loginAs(context, "product", baseURL);
  36 |   for (const path of ["/library", "/ask", "/builder", "/requests", "/admin"]) {
  37 |     const res = await page.goto(path);
  38 |     expect(res?.status()).toBeLessThan(400);
  39 |   }
  40 | });
  41 | 
```