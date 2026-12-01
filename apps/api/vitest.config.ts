import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [cloudflareTest({ wrangler: { configPath: "./wrangler.jsonc" } })],
  test: {
    setupFiles: ["./test/setup.ts"],
    // The first request in each test isolate loads Better Auth, which can take more than the
    // default 5 s on a cold cache while files run in parallel.
    testTimeout: 20_000,
  },
});
