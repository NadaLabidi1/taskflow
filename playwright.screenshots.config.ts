import { defineConfig, devices } from "@playwright/test";

import baseConfig from "./playwright.config";

// README screenshots (`npm run screenshots`), taken from a real demo copy of
// Pixel Studio so they always match the current UI. Separate from the test
// suite: same production server, different folder, no retries or reports.
export default defineConfig({
  ...baseConfig,
  testDir: "./scripts/screenshots",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: "list",
  timeout: 180_000,
  projects: [
    {
      name: "screenshots",
      // 2× pixels: sharp on high-density screens and when GitHub scales them down.
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
    },
  ],
});
