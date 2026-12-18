import { expect, test } from "@playwright/test";
import { loginAs } from "../helpers/e2e";

test("unauthenticated visit to / redirects to /login", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login/);
});

for (const user of ["product", "regular", "leadership"] as const) {
  test(`fixture user ${user} reaches the dashboard`, async ({ page, context, baseURL }) => {
    await loginAs(context, user, baseURL);
    const res = await page.goto("/");
    expect(res?.status()).toBeLessThan(400);
    await expect(page).not.toHaveURL(/\/login/);
  });
}
