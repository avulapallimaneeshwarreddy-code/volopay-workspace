# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: hercules.spec.ts >> Leadership Vault tab only for leadership
- Location: tests/e2e/hercules.spec.ts:13:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('navigation', { name: 'Library sections' }).getByRole('link', { name: 'Ask Hercules' })
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('navigation', { name: 'Library sections' }).getByRole('link', { name: 'Ask Hercules' }) with timeout 10000ms
  - waiting for getByRole('navigation', { name: 'Library sections' }).getByRole('link', { name: 'Ask Hercules' })

```

```yaml
- link "Skip to content":
  - /url: "#main"
- banner:
  - link "Hercules":
    - /url: /
  - text: Acting as
  - combobox "Acting as Acting as":
    - option "Product user"
    - option "Regular user (sales)" [selected]
    - option "Leadership admin"
    - option "Design team"
  - navigation "Primary":
    - paragraph: Outreach
    - link "Requests":
      - /url: /requests
    - link "Mail":
      - /url: /mail
    - paragraph: Knowledge
    - link "Library":
      - /url: /library/product
    - link "Settings":
      - /url: /admin
- complementary:
  - link "Hercules":
    - /url: /
  - navigation "Primary":
    - paragraph: Outreach
    - link "Requests":
      - /url: /requests
    - link "Mail":
      - /url: /mail
    - paragraph: Knowledge
    - link "Library":
      - /url: /library/product
    - link "Settings":
      - /url: /admin
  - text: "Test mode: email goes to a test sink Acting as"
  - combobox:
    - option "Product user"
    - option "Regular user (sales)" [selected]
    - option "Leadership admin"
    - option "Design team"
- main:
  - navigation "Library sections":
    - link "Product Hub":
      - /url: /library/product
    - link "Design Library":
      - /url: /library/design
    - link "Deck Builder":
      - /url: /builder
  - heading "Product Hub" [level=1]
  - paragraph: Team assets, tags and publish state.
  - button "Upload"
  - searchbox "Search this library"
  - button "Show grid"
  - group "File type":
    - button "All" [pressed]
    - button "Docs"
  - paragraph: 2 of 2 files
  - table "Assets":
    - caption: Assets
    - rowgroup:
      - row "Title Type Tags State External Actions":
        - columnheader "Title"
        - columnheader "Type"
        - columnheader "Tags"
        - columnheader "State"
        - columnheader "External"
        - columnheader "Actions"
    - rowgroup:
      - row "Cards product overview rev 1 md cards live Approved Download Cards product overview":
        - cell "Cards product overview rev 1"
        - cell "md"
        - cell "cards"
        - cell "live"
        - cell "Approved"
        - cell "Download Cards product overview":
          - button "Download Cards product overview": Download
      - row "AP automation integration guide rev 1 md apintegration planned Internal only Download AP automation integration guide":
        - cell "AP automation integration guide rev 1"
        - cell "md"
        - cell "apintegration"
        - cell "planned"
        - cell "Internal only"
        - cell "Download AP automation integration guide":
          - button "Download AP automation integration guide": Download
- button "Ask Hercules": Ask
- alert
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
  8  |   await expect(nav.getByRole("link")).toHaveText(["Requests", "Mail", "Library", "Settings"]);
  9  |   await expect(page.getByTestId("mode-badge")).toHaveText("Test mode: email goes to a test sink");
  10 |   await expect(page).toHaveTitle("Hercules");
  11 | });
  12 | 
  13 | test("Leadership Vault tab only for leadership", async ({ page, context, baseURL }) => {
  14 |   await loginAs(context, "regular", baseURL);
  15 |   await page.goto("/library/product");
  16 |   const tabs = page.getByRole("navigation", { name: "Library sections" });
> 17 |   await expect(tabs.getByRole("link", { name: "Ask Hercules" })).toBeVisible();
     |                                                                  ^ Error: expect(locator).toBeVisible() failed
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