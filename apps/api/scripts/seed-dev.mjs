// Seeds the demo mover "Alex" into a local dev server. Run `pnpm dev` first.
// The route exists only when ENVIRONMENT is dev or test, and it needs the test-support token.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const vars = new URL("../.dev.vars", import.meta.url);
let token = process.env.TEST_SUPPORT_TOKEN;
if (token === undefined) {
  try {
    const line = readFileSync(fileURLToPath(vars), "utf8")
      .split("\n")
      .find((l) => l.startsWith("TEST_SUPPORT_TOKEN="));
    token = line
      ?.slice("TEST_SUPPORT_TOKEN=".length)
      .trim()
      .replace(/^["']|["']$/g, "");
  } catch {
    // No .dev.vars file; fall through to the message below.
  }
}
if (token === undefined || token === "") {
  console.error(
    "TEST_SUPPORT_TOKEN is not set. Add it to apps/api/.dev.vars (see .dev.vars.example).",
  );
  process.exit(1);
}

const base = process.env.API_URL ?? "http://localhost:8787";
const email = process.env.SEED_EMAIL ?? "alex@example.test";
let res;
try {
  res = await fetch(`${base}/api/test/seed-demo`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-test-support-token": token },
    body: JSON.stringify({ email }),
  });
} catch {
  console.error(`Could not reach ${base}. Is \`pnpm dev\` running?`);
  process.exit(1);
}
if (!res.ok) {
  console.error(
    `Seeding failed with status ${String(res.status)}. Is the server in dev mode with the same token?`,
  );
  process.exit(1);
}
const { counts } = await res.json();
console.log(
  `Seeded ${email}: ${counts.tasks} tasks, ${counts.options} housing options, ${counts.places} saved place.`,
);
console.log(
  "Open http://localhost:5173 and sign in as that user (the dev sign-in button), or reuse the session cookie.",
);
