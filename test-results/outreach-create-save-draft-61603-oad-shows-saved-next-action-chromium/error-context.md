# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: outreach.spec.ts >> create, save, draft, send once, reload shows saved next action
- Location: tests/e2e/outreach.spec.ts:10:1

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
  3  | import { readOutbox } from "../helpers/shared";
  4  | 
  5  | // Frontend contract assumed: /requests/new has "Need" field + Save button; /requests/[id] has contact rows,
  6  | // "Next action" field, "Generate draft" / "Create draft", editable draft, and a "Send" button that is
  7  | // disabled while sending. Unmatched selectors => adjust here, not in the app.
  8  | test.beforeEach(async ({ context, baseURL }) => loginAs(context, "product", baseURL));
  9  | 
  10 | test("create, save, draft, send once, reload shows saved next action", async ({ page }) => {
  11 |   const marker = `QA-${Date.now()}`;
  12 |   await page.goto("/requests/new");
> 13 |   await page.getByLabel("What do you need?").fill(`Issuing APIs and sandbox ${marker}`);
     |                                              ^ Error: locator.fill: Test timeout of 60000ms exceeded.
  14 |   await page.getByRole("button", { name: "Extract fields" }).click();
  15 |   await page.getByRole("radio", { name: /issuing apis/i }).check({ force: true });
  16 |   await page.getByRole("button", { name: "Find contacts" }).click();
  17 |   await page
  18 |     .getByTestId("contact-row")
  19 |     .first()
  20 |     .getByRole("button", { name: /use in email/i })
  21 |     .click();
  22 |   await expect(page).toHaveURL(/\/requests\/[0-9a-f-]{36}/);
  23 | 
  24 |   await page.getByLabel("Next action").fill(`Follow up ${marker}`);
  25 |   await page.getByRole("button", { name: "Save next action" }).click();
  26 |   await expect(page.getByRole("status").filter({ hasText: /saved/i })).toBeVisible();
  27 | 
  28 |   await page.getByLabel("Desired next step").fill("20-minute technical discovery call");
  29 |   await page.getByRole("button", { name: /create draft/i }).click();
  30 |   const subject = page.getByLabel("Subject");
  31 |   await expect(subject).not.toHaveValue("");
  32 |   await subject.fill(`Subject ${marker}`);
  33 |   await page.getByLabel("Recipient email").fill("partner@example.test");
  34 | 
  35 |   const before = readOutbox().length;
  36 |   const send = page.getByRole("button", { name: "Send email" });
  37 |   await send.dblclick(); // double-click must produce a single attempt
  38 |   await expect(
  39 |     page.getByText(/Recorded in test sink, not delivered|Accepted by the mail provider|Recorded as sent/),
  40 |   ).toBeVisible();
  41 | 
  42 |   const delivered = readOutbox().filter((m) => JSON.stringify(m).includes(`Subject ${marker}`));
  43 |   expect(delivered).toHaveLength(1);
  44 |   expect(readOutbox().length - before).toBe(1);
  45 | 
  46 |   await page.reload();
  47 |   await expect(page.getByLabel("Next action")).toHaveValue(`Follow up ${marker}`);
  48 | });
  49 | 
```