# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: request-intake.spec.ts >> voice input shows unsupported message
- Location: tests/e2e/request-intake.spec.ts:36:1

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
  20 |   await page.getByLabel("What do you need?").fill("Hello");
  21 |   await page.getByRole("button", { name: "Extract fields" }).click();
  22 |   await page.getByLabel("What do you need?").fill("");
  23 |   await page.getByLabel("What do you want to do?").selectOption("direct_sales");
  24 |   await page.getByLabel("Volopay product").selectOption("Treasury");
  25 |   const chips = page.getByLabel("Companies");
  26 |   await chips.fill("Acme Corp");
  27 |   await chips.press("Enter");
  28 |   await chips.fill("Zeta,");
  29 |   await expect(page.getByRole("button", { name: "Remove Zeta" })).toBeVisible();
  30 |   await expect(page.getByLabel("What do you need?")).toHaveValue(/Direct sales.*Treasury.*Acme Corp, Zeta/);
  31 |   await page.getByLabel("Market").selectOption("__other__");
  32 |   await page.getByLabel("Market, other").fill("Kenya");
  33 |   await expect(page.getByTestId("search-plan")).toContainText("Direct sales for Treasury at Acme Corp, Zeta");
  34 | });
  35 | 
  36 | test("voice input shows unsupported message", async ({ page }) => {
  37 |   await page.addInitScript(() => {
  38 |     delete (window as unknown as Record<string, unknown>).SpeechRecognition;
  39 |     delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
  40 |   });
  41 |   await page.goto("/requests/new");
> 42 |   await expect(page.getByText("Voice input works in Chrome and Edge")).toBeVisible();
     |                                                                        ^ Error: expect(locator).toBeVisible() failed
  43 |   await expect(page.getByRole("button", { name: "Start voice input" })).toBeDisabled();
  44 | });
  45 | 
  46 | test("voice transcript is appended, then extracted on stop", async ({ page }) => {
  47 |   await page.addInitScript(() => {
  48 |     class Fake {
  49 |       lang = "";
  50 |       continuous = false;
  51 |       interimResults = false;
  52 |       onresult: ((e: unknown) => void) | null = null;
  53 |       onend: (() => void) | null = null;
  54 |       onerror: (() => void) | null = null;
  55 |       start() {
  56 |         setTimeout(
  57 |           () =>
  58 |             this.onresult?.({
  59 |               resultIndex: 0,
  60 |               results: [{ isFinal: false, 0: { transcript: "a Deloitte partnership for payables" } }],
  61 |             }),
  62 |           50,
  63 |         );
  64 |       }
  65 |       stop() {
  66 |         setTimeout(() => this.onend?.(), 10);
  67 |       }
  68 |     }
  69 |     (window as unknown as Record<string, unknown>).SpeechRecognition = Fake;
  70 |     (window as unknown as Record<string, unknown>).webkitSpeechRecognition = Fake;
  71 |   });
  72 |   await page.goto("/requests/new");
  73 |   await page.getByRole("button", { name: "Start voice input" }).click();
  74 |   await expect(page.getByText("Listening")).toBeVisible();
  75 |   await expect(page.getByLabel("What do you need?")).toHaveValue(/Deloitte partnership for payables/);
  76 |   await page.getByRole("button", { name: "Stop voice input" }).click();
  77 |   await expect(page.getByLabel("Volopay product")).toHaveValue("Accounts Payable");
  78 |   await expect(page.getByRole("button", { name: "Remove Deloitte" })).toBeVisible();
  79 | });
  80 | 
```