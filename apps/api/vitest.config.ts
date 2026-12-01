import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [cloudflareTest({ wrangler: { configPath: "./wrangler.jsonc" } })],
  test: {
    setupFiles: ["./test/setup.ts"],
    // `test/setup.ts` warms each isolate (loads the Worker and Better Auth) in a hook with its
    // own 120 s budget. On GitHub runners, where `pnpm test` also runs the web suite at the same
    // time, single tests still passed 20 s once (main went red on 2026-12-01), so allow a minute.
    testTimeout: 60_000,
  },
});
