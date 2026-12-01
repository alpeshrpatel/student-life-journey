import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [cloudflareTest({ wrangler: { configPath: "./wrangler.jsonc" } })],
  test: {
    setupFiles: ["./test/setup.ts"],
    // `test/setup.ts` warms each isolate (loads the Worker and Better Auth) in a hook with its
    // own 120 s budget; tests still get 20 s for slow D1 work on a busy runner.
    testTimeout: 20_000,
  },
});
