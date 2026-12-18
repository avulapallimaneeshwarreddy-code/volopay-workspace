# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: request-intake.spec.ts >> voice input shows unsupported message
- Location: tests/e2e/request-intake.spec.ts:33:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Voice input works in Chrome and Edge')
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText('Voice input works in Chrome and Edge') with timeout 10000ms
  - waiting for getByText('Voice input works in Chrome and Edge')

```

```yaml
- alert
```

# Test source

```ts
  1  | import { expect, test } from "@playwright/test";
  2  | import { loginAs } from "../helpers/e2e";
  3  | 
  4  | test.beforeEach(async ({ context, baseURL }) => loginAs(context, "product", baseURL));
  5  | 
  6  | test("extraction fills dropdowns, chips and the search plan", async ({ page }) => {
  7  |   await page.goto("/requests/new");
  8  |   await page.getByLabel("What do you need?").fill("I want a KPMG partnership for account receivables");
  9  |   await page.getByRole("button", { name: "Extract fields" }).click();
  10 |   await expect(page.getByLabel("What do you want to do?")).toHaveValue("technical_partnership");
  11 |   await expect(page.getByLabel("Volopay product")).toHaveValue("Accounts Receivable");
  12 |   await expect(page.getByRole("button", { name: "Remove KPMG" })).toBeVisible();
  13 |   await expect(page.getByTestId("search-plan")).toContainText(
  14 |     "Partnership for Accounts Receivable at KPMG: alliances and partnerships leads, finance transformation and AR practice leads",
  15 |   );
  16 | });
  17 | 
  18 | test("dropdowns and chips keep text and fields in sync", async ({ page }) => {
  19 |   await page.goto("/requests/new");
  20 |   await page.getByLabel("What do you want to do?").selectOption("direct_sales");
  21 |   await page.getByLabel("Volopay product").selectOption("Treasury");
  22 |   const chips = page.getByLabel("Companies");
  23 |   await chips.fill("Acme Corp");
  24 |   await chips.press("Enter");
  25 |   await chips.fill("Zeta,");
  26 |   await expect(page.getByRole("button", { name: "Remove Zeta" })).toBeVisible();
  27 |   await expect(page.getByLabel("What do you need?")).toHaveValue(/Direct sales.*Treasury.*Acme Corp, Zeta/);
  28 |   await page.getByLabel("Market").selectOption("__other__");
  29 |   await page.getByLabel("Market, other").fill("Kenya");
  30 |   await expect(page.getByTestId("search-plan")).toContainText("Direct sales for Treasury at Acme Corp, Zeta");
  31 | });
  32 | 
  33 | test("voice input shows unsupported message", async ({ page }) => {
  34 |   await page.addInitScript(() => {
  35 |     delete (window as unknown as Record<string, unknown>).SpeechRecognition;
  36 |     delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
  37 |   });
  38 |   await page.goto("/requests/new");
> 39 |   await expect(page.getByText("Voice input works in Chrome and Edge")).toBeVisible();
     |                                                                        ^ Error: expect(locator).toBeVisible() failed
  40 |   await expect(page.getByRole("button", { name: "Start voice input" })).toBeDisabled();
  41 | });
  42 | 
  43 | test("voice transcript is appended, then extracted on stop", async ({ page }) => {
  44 |   await page.addInitScript(() => {
  45 |     class Fake {
  46 |       lang = "";
  47 |       continuous = false;
  48 |       interimResults = false;
  49 |       onresult: ((e: unknown) => void) | null = null;
  50 |       onend: (() => void) | null = null;
  51 |       onerror: (() => void) | null = null;
  52 |       start() {
  53 |         setTimeout(
  54 |           () =>
  55 |             this.onresult?.({
  56 |               resultIndex: 0,
  57 |               results: [{ isFinal: false, 0: { transcript: "a Deloitte partnership for payables" } }],
  58 |             }),
  59 |           50,
  60 |         );
  61 |       }
  62 |       stop() {
  63 |         setTimeout(() => this.onend?.(), 10);
  64 |       }
  65 |     }
  66 |     (window as unknown as Record<string, unknown>).SpeechRecognition = Fake;
  67 |     (window as unknown as Record<string, unknown>).webkitSpeechRecognition = Fake;
  68 |   });
  69 |   await page.goto("/requests/new");
  70 |   await page.getByRole("button", { name: "Start voice input" }).click();
  71 |   await expect(page.getByText("Listening")).toBeVisible();
  72 |   await expect(page.getByLabel("What do you need?")).toHaveValue(/Deloitte partnership for payables/);
  73 |   await page.getByRole("button", { name: "Stop voice input" }).click();
  74 |   await expect(page.getByLabel("Volopay product")).toHaveValue("Accounts Payable");
  75 |   await expect(page.getByRole("button", { name: "Remove Deloitte" })).toBeVisible();
  76 | });
  77 | 
```