import { defineConfig, devices } from "@playwright/test";

// End-to-end tests (PRD §19, "critical workflows"). They drive a real browser
// against a production build and the local Supabase stack (`npm run db:start`).
//
// Each test signs up its own users with unique emails, so tests don't depend
// on the seed, on each other, or on run order, and need no database reset.
// Local Supabase Auth allows 30 sign-ins/sign-ups per 5 minutes per IP
// (supabase/config.jsonc); one run uses about a dozen, so back-to-back runs
// can hit it ("Too many attempts" on the sign-up page).
const PORT = 3200;

export default defineConfig({
  testDir: "./e2e",
  // Every test creates its own workspace, so they can run in parallel; a few
  // at a time, since sign-ups (password hashing) load the local auth server.
  fullyParallel: true,
  workers: 3,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // A production build: what users get, and much faster than `next dev`.
    command: `npm run build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    // Locally, a server already on this port is reused (handy for re-running
    // one test), but it then serves whatever build it started with: stop it
    // after changing app code.
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
