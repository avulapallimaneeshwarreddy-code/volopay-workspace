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
  await page.getByLabel("What do you need?").fill(`Issuing APIs and sandbox ${marker}`);
  await page.getByRole("button", { name: "Extract fields" }).click();
  await page.getByText("Edit details (optional)").click();
  await page.getByRole("radio", { name: /issuing apis/i }).check({ force: true });
  await page.getByRole("button", { name: "Find contacts" }).click();
  await page
    .getByTestId("contact-row")
    .first()
    .getByRole("button", { name: /select and draft|use in email/i })
    .click();
  await expect(page).toHaveURL(/\/requests\/[0-9a-f-]{36}/);

  await page.getByLabel("Next action").fill(`Follow up ${marker}`);
  await page.getByRole("button", { name: "Save next action" }).click();
  await expect(page.getByRole("status").filter({ hasText: /saved/i })).toBeVisible();

  await page.getByLabel("Desired next step").fill("20-minute technical discovery call");
  await page.getByRole("button", { name: /create draft/i }).click();
  const subject = page.getByLabel("Subject");
  await expect(subject).not.toHaveValue("");
  await subject.fill(`Subject ${marker}`);
  await page.getByLabel("Recipient email").fill("partner@example.test");

  const before = readOutbox().length;
  const send = page.getByRole("button", { name: "Send email" });
  await send.dblclick(); // double-click must produce a single attempt
  await expect(
    page.getByText(/Recorded in test sink, not delivered|Accepted by the mail provider|Recorded as sent/),
  ).toBeVisible();

  const delivered = readOutbox().filter((m) => JSON.stringify(m).includes(`Subject ${marker}`));
  expect(delivered).toHaveLength(1);
  expect(readOutbox().length - before).toBe(1);

  await page.reload();
  await expect(page.getByLabel("Next action")).toHaveValue(`Follow up ${marker}`);
});
