import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [cloudflareTest({ wrangler: { configPath: "./wrangler.jsonc" } })],
  test: {
    setupFiles: ["./test/setup.ts"],
    // The first request in each test isolate loads Better Auth, which can take more than the
    // default 5 s on a cold cache while files run in parallel. On GitHub runners, where `pnpm test`
    // also runs the web suite at the same time, it passed 20 s (main went red on 2026-12-01 and
    // the deploy was skipped), so allow a minute.
    testTimeout: 60_000,
  },
});
