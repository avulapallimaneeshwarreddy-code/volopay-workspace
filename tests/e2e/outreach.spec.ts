import { expect, test } from "@playwright/test";
import { loginAs } from "../helpers/e2e";
import { readOutbox } from "../helpers/shared";

// Frontend contract assumed: /requests/new has "Need" field + Save button; /requests/[id] has contact rows,
// "Next action" field, "Generate draft" / "Create draft", editable draft, and a "Send" button that is
// disabled while sending. Unmatched selectors => adjust here, not in the app.
test.beforeEach(async ({ context, baseURL }) => loginAs(context, "product", baseURL));

test("create, save, draft, send once, reload shows saved next action", async ({ page }) => {
  const marker = `QA-${Date.now()}`;
  await page.goto("/requests/new");
  await page.getByLabel(/need/i).first().fill(`Issuing APIs and sandbox ${marker}`);
  await page.getByRole("radio", { name: /issuing apis/i }).check();
  await page.getByRole("button", { name: /rank|find contacts|search/i }).click();
  await page
    .getByTestId("contact-row")
    .first()
    .getByRole("button", { name: /select|choose/i })
    .click();
  await page.getByLabel(/next action/i).fill(`Follow up ${marker}`);
  await page.getByRole("button", { name: /save/i }).click();
  await expect(page).toHaveURL(/\/requests\/[0-9a-f-]{36}/);

  await page.getByRole("button", { name: /draft/i }).first().click();
  const subject = page.getByLabel(/subject/i);
  await expect(subject).not.toHaveValue("");
  await subject.fill(`Subject ${marker}`);
  await page.getByLabel(/^(to|recipient)/i).fill("partner@example.test");

  const before = readOutbox().length;
  const send = page.getByRole("button", { name: /^send/i });
  await send.dblclick(); // double-click must produce a single attempt
  await expect(page.getByText(/sent/i).first()).toBeVisible();

  const delivered = readOutbox().filter((m) => JSON.stringify(m).includes(`Subject ${marker}`));
  expect(delivered).toHaveLength(1);
  expect(readOutbox().length - before).toBe(1);

  await page.reload();
  await expect(page.getByText(`Follow up ${marker}`)).toBeVisible();
});
