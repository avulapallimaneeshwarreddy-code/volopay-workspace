import { defineConfig } from "vitest/config";
// Run with: npx vitest run --config tests/api/vitest.config.ts   (needs BASE_URL server, AUTH_MODE=fixture)
export default defineConfig({
  test: { include: ["tests/api/**/*.test.ts"], testTimeout: 30_000, fileParallelism: false },
});
