import { defineConfig, devices } from "@playwright/test";

// The browser talks to the Worker directly, which also serves the built SPA: same origin, real cookies.
export default defineConfig({
  testDir: "./e2e",
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: "http://localhost:8787", trace: "retain-on-failure" },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 } },
    },
    {
      // The same journey with the sidebar layout (S-R1-089 runs on a phone and a desktop).
      name: "desktop",
      testMatch: /(core-journey|a11y)\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: {
    command: "pnpm --filter @slj/web build && pnpm --filter @slj/api dev:e2e",
    url: "http://localhost:8787/api/v1/health",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
