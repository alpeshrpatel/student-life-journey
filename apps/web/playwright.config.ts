import { defineConfig, devices } from "@playwright/test";

// The browser talks to the Worker directly, which also serves the built SPA: same origin, real cookies.
export default defineConfig({
  testDir: "./e2e",
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: "http://localhost:8787", trace: "retain-on-failure" },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: {
    command: "pnpm --filter @slj/web build && pnpm --filter @slj/api dev:e2e",
    url: "http://localhost:8787/api/v1/health",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
