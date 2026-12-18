import { expect, test } from "@playwright/test";
import { loginAs } from "../helpers/e2e";

test.beforeEach(async ({ context, baseURL }) => loginAs(context, "product", baseURL));

test("extraction fills dropdowns, chips and the search plan", async ({ page }) => {
  await page.goto("/requests/new");
  await page.getByLabel("What do you need?").fill("I want a KPMG partnership for account receivables");
  await page.getByRole("button", { name: "Extract fields" }).click();
  await page.getByText("Edit details (optional)").click();
  await expect(page.getByLabel("What do you want to do?")).toHaveValue("technical_partnership");
  await expect(page.getByLabel("Volopay product")).toHaveValue("Accounts Receivable");
  await expect(page.getByRole("button", { name: "Remove KPMG" })).toBeVisible();
  await expect(page.getByTestId("search-plan")).toContainText(
    "Partnership for Accounts Receivable at KPMG: alliances and partnerships leads, finance transformation and AR practice leads",
  );
});

test("dropdowns and chips keep text and fields in sync", async ({ page }) => {
  await page.goto("/requests/new");
  await page.getByLabel("What do you need?").fill("Hello");
  await page.getByRole("button", { name: "Extract fields" }).click();
  await page.getByText("Edit details (optional)").click();
  await page.getByLabel("What do you need?").fill("");
  await page.getByLabel("What do you want to do?").selectOption("direct_sales");
  await page.getByLabel("Volopay product").selectOption("Treasury");
  const chips = page.getByLabel("Companies");
  await chips.fill("Acme Corp");
  await chips.press("Enter");
  await chips.fill("Zeta,");
  await expect(page.getByRole("button", { name: "Remove Zeta" })).toBeVisible();
  await expect(page.getByLabel("What do you need?")).toHaveValue(/Direct sales.*Treasury.*Acme Corp, Zeta/);
  await page.getByLabel("Market").selectOption("__other__");
  await page.getByLabel("Market, other").fill("Kenya");
  await expect(page.getByTestId("search-plan")).toContainText("Direct sales for Treasury at Acme Corp, Zeta");
});

test("voice input shows unsupported message", async ({ page }) => {
  await page.addInitScript(() => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
  });
  await page.goto("/requests/new");
  await expect(page.getByText("Voice input works in Chrome and Edge")).toBeVisible();
  await expect(page.getByRole("button", { name: "Start voice input" })).toBeDisabled();
});

test("voice transcript is appended, then extracted on stop", async ({ page }) => {
  await page.addInitScript(() => {
    class Fake {
      lang = "";
      continuous = false;
      interimResults = false;
      onresult: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      start() {
        setTimeout(
          () =>
            this.onresult?.({
              resultIndex: 0,
              results: [{ isFinal: false, 0: { transcript: "a Deloitte partnership for payables" } }],
            }),
          50,
        );
      }
      stop() {
        setTimeout(() => this.onend?.(), 10);
      }
    }
    (window as unknown as Record<string, unknown>).SpeechRecognition = Fake;
    (window as unknown as Record<string, unknown>).webkitSpeechRecognition = Fake;
  });
  await page.goto("/requests/new");
  await page.getByRole("button", { name: "Start voice input" }).click();
  await expect(page.getByText("Listening")).toBeVisible();
  await expect(page.getByLabel("What do you need?")).toHaveValue(/Deloitte partnership for payables/);
  await page.getByRole("button", { name: "Stop voice input" }).click();
  await page.getByText("Edit details (optional)").click();
  await expect(page.getByLabel("Volopay product")).toHaveValue("Accounts Payable");
  await expect(page.getByRole("button", { name: "Remove Deloitte" })).toBeVisible();
});
