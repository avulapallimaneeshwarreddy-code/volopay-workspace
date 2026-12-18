import type { BrowserContext, Page } from "@playwright/test";
import type { FixtureUser } from "./shared";

export async function loginAs(context: BrowserContext, user: FixtureUser, baseURL = "http://localhost:3100") {
  await context.clearCookies();
  await context.addCookies([{ name: "fixture_user", value: user, url: baseURL }]);
}

export async function fillIfPresent(page: Page, label: RegExp, value: string) {
  const el = page.getByLabel(label).first();
  if (await el.count()) await el.fill(value);
}
