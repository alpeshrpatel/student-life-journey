import { env } from "cloudflare:workers";
import { beforeAll } from "vitest";
import { applyMigrations } from "./helpers/db.js";

beforeAll(async () => {
  await applyMigrations(env.DB);
  // Each test file runs in a fresh isolate, and loading the app (Better Auth included) is the
  // slow part of its first request. Load it here, under the hook's own budget, so the cold load
  // is not charged to whichever test runs first (it took over 20 s on a busy CI runner).
  // Imported directly, not via the Worker entry, so files that mock `@sentry/cloudflare` still work.
  await Promise.all([import("../src/app.js"), import("../src/infra/auth/auth.js")]);
}, 120_000);
