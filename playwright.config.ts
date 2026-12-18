import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 3100);
const BASE_URL = process.env.APP_URL ?? `http://localhost:${PORT}`;
// Set PW_SERVER=dev for a faster local loop (next dev). CI uses the production build.
const command =
  process.env.PW_SERVER === "dev" ? `npm run dev -- -p ${PORT}` : `npm run build && npm run start -- -p ${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1, // specs share .data/outbox.json and the fixture store
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: BASE_URL, trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        ...(process.env.PW_CHROME ? { launchOptions: { executablePath: process.env.PW_CHROME } } : {}),
      },
    },
  ],
  // Skip starting a server when pointing at an already-running one (BASE_URL set externally with PW_NO_SERVER=1).
  webServer: process.env.PW_NO_SERVER
    ? undefined
    : {
        command,
        url: `${BASE_URL}/login`,
        reuseExistingServer: !process.env.CI,
        timeout: 240_000,
        env: {
          AUTH_MODE: "fixture",
          MAIL_PROVIDER: "test_sink",
          NODE_ENV: process.env.PW_SERVER === "dev" ? "development" : "production",
        },
      },
});
