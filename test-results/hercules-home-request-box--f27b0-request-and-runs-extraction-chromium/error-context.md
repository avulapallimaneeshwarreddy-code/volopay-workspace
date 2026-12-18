# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: hercules.spec.ts >> home request box prefills the new request and runs extraction
- Location: tests/e2e/hercules.spec.ts:24:1

# Error details

```
Test timeout of 60000ms exceeded.
```

```
Error: locator.click: Test timeout of 60000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: 'Go', exact: true })
    - locator resolved to <button disabled type="button" class="inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold transition duration-200 disabled:cursor-not-allowed bg-[#1d1d1f] text-white hover:bg-black active:scale-[0.98] disabled:bg-[#1d1d1f]/30 disabled:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-indigo ">Go</button>
  - attempting click action
    2 × waiting for element to be visible, enabled and stable
      - element is not stable
    - retrying click action
    - waiting 20ms
    2 × waiting for element to be visible, enabled and stable
      - element is not stable
    - retrying click action
      - waiting 100ms
    - waiting for element to be visible, enabled and stable
    - element is not stable
  114 × retrying click action
        - waiting 500ms
        - waiting for element to be visible, enabled and stable
        - element is not enabled
  - retrying click action
    - waiting 500ms
    - waiting for element to be visible, enabled and stable

```

# Page snapshot

```yaml
- generic [ref=e1]:
  - generic [ref=e2]:
    - link "Skip to content" [ref=e3] [cursor=pointer]:
      - /url: "#main"
    - banner [ref=e4]:
      - generic [ref=e5]:
        - link "Hercules" [ref=e6] [cursor=pointer]:
          - /url: ""
        - generic [ref=e7]:
          - text: Acting as
          - combobox "Acting as Acting as" [ref=e8]:
            - option "Product user" [selected]
            - option "Regular user (sales)"
            - option "Leadership admin"
            - option "Design team"
      - navigation "Primary" [ref=e10]:
        - generic [ref=e11]:
          - paragraph [ref=e12]: Workspace
          - link "Home" [ref=e13] [cursor=pointer]:
            - /url: ""
        - generic [ref=e14]:
          - paragraph [ref=e15]: Outreach
          - link "Requests" [ref=e16] [cursor=pointer]:
            - /url: requests
          - link "Mail" [ref=e17] [cursor=pointer]:
            - /url: mail
        - generic [ref=e18]:
          - paragraph [ref=e19]: Knowledge
          - link "Library" [ref=e20] [cursor=pointer]:
            - /url: library/product
        - link "Settings" [ref=e22] [cursor=pointer]:
          - /url: admin
    - generic [ref=e23]:
      - complementary [ref=e24]:
        - link "Hercules" [ref=e25] [cursor=pointer]:
          - /url: ""
        - navigation "Primary" [ref=e27]:
          - generic [ref=e28]:
            - paragraph [ref=e29]: Workspace
            - link "Home" [ref=e30] [cursor=pointer]:
              - /url: ""
          - generic [ref=e31]:
            - paragraph [ref=e32]: Outreach
            - link "Requests" [ref=e33] [cursor=pointer]:
              - /url: requests
            - link "Mail" [ref=e34] [cursor=pointer]:
              - /url: mail
          - generic [ref=e35]:
            - paragraph [ref=e36]: Knowledge
            - link "Library" [ref=e37] [cursor=pointer]:
              - /url: library/product
          - link "Settings" [ref=e39] [cursor=pointer]:
            - /url: admin
        - generic [ref=e40]:
          - text: "Test mode: email goes to a test sink"
          - generic [ref=e41]:
            - text: Acting as
            - combobox [ref=e42]:
              - option "Product user" [selected]
              - option "Regular user (sales)"
              - option "Leadership admin"
              - option "Design team"
      - main [ref=e43]:
        - generic [ref=e44]:
          - generic [ref=e45]:
            - heading "What do you want to do?" [level=1] [ref=e46]
            - generic [ref=e47]:
              - textbox "What do you want to do?" [active] [ref=e48]:
                - /placeholder: e.g. Find a commercial card network contact in India for AP > Cards
                - text: Issuing APIs and sandbox for commercial cards in India
              - button "Go" [disabled] [ref=e50]
          - region "Needs you now" [ref=e51]:
            - heading "Needs you now" [level=2] [ref=e52]
            - status [ref=e54]: Loading...
          - region "Recent requests" [ref=e55]:
            - generic [ref=e56]:
              - heading "Recent requests" [level=2] [ref=e57]
              - link "All requests" [ref=e58] [cursor=pointer]:
                - /url: requests
          - navigation "Quick links" [ref=e59]:
            - link "New request" [ref=e60] [cursor=pointer]:
              - /url: requests/new
            - link "Mail" [ref=e61] [cursor=pointer]:
              - /url: mail
            - link "Library" [ref=e62] [cursor=pointer]:
              - /url: library/product
            - link "Ask" [ref=e63] [cursor=pointer]:
              - /url: ask
  - alert [ref=e64]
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
  8  |   await expect(nav.getByRole("link")).toHaveText(["Home", "Requests", "Mail", "Library", "Settings"]);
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
> 28 |   await page.getByRole("button", { name: "Go", exact: true }).click();
     |                                                               ^ Error: locator.click: Test timeout of 60000ms exceeded.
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