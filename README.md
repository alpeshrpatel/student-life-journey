# Student Life Journey

A relocation companion for students moving to a new city: it turns your route, dates, budget and housing situation into the one thing to do next, with deterministic money and date maths and an AI concierge on top. The promise: **know what to do next**, without invented listings or prices.

## Status

Release **R0 (walking skeleton)** is in progress: Google-ready sign-in, onboarding, the dashboard API, the app shell and security headers work locally; hosting, Google credentials and error reporting wait on account setup. The board is in [`docs/BOARD.md`](docs/BOARD.md); story-by-story execution is recorded in [`docs/plan/EXECUTION_LOG.md`](docs/plan/EXECUTION_LOG.md).

## Quick start

Prerequisites: **Node 24** and **pnpm 12** (the exact versions are pinned in `mise.toml` and `.node-version`).

```bash
pnpm install
cp apps/api/.dev.vars.example apps/api/.dev.vars
pnpm --filter @slj/api db:migrate:local
pnpm dev
```

Open <http://localhost:5173>. The web app (Vite) proxies `/api` to the API Worker on <http://localhost:8787>.

**Signing in locally.** Google sign-in needs your own OAuth client (story S-R0-011). Until then, use the development-only session endpoint: open the browser console on <http://localhost:5173> and run

```js
await fetch("/api/test/session", {
  method: "POST",
  headers: { "content-type": "application/json", "x-test-support-token": "local-test-token" },
  body: JSON.stringify({ email: "you@example.com", name: "Your Name" }),
});
location.assign("/dashboard");
```

You land on onboarding; after two steps you reach the dashboard. The endpoint exists only when `ENVIRONMENT` is `dev` or `test`, and the API refuses to start in preview or production if `TEST_SUPPORT_TOKEN` is set.

## Commands

Run from the repository root.

| Command                                   | What it does                                                                                       |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `pnpm dev`                                | API Worker (`wrangler dev`, port 8787) and web app (Vite, port 5173) together                      |
| `pnpm build`                              | Builds the web app, then dry-runs the Worker bundle (nothing is deployed)                          |
| `pnpm typecheck`                          | TypeScript in every package                                                                        |
| `pnpm lint`                               | ESLint over the repository                                                                         |
| `pnpm format` / `pnpm format:check`       | Prettier write / check                                                                             |
| `pnpm test`                               | Unit and integration tests in every package (API tests run on the Workers runtime with a local D1) |
| `pnpm depcruise`                          | Dependency boundary rules                                                                          |
| `pnpm --filter @slj/api db:migrate:local` | Applies D1 migrations to the local database                                                        |
| `pnpm --filter @slj/api db:generate`      | Generates a migration from the Drizzle schema                                                      |

CI (`.github/workflows/ci.yml`) runs format, lint, types, boundaries, tests, build, a production dependency audit and a secret scan on every pull request.

## Repository map

```text
apps/
  api/          @slj/api — Hono API on a Cloudflare Worker, D1 via Drizzle, Better Auth
  web/          @slj/web — Vite + React single-page app (also served by the Worker as static assets)
packages/
  domain/       @slj/domain — pure rules: dates, first priority, shared enums
  contracts/    @slj/contracts — Zod request/response schemas shared by API and clients
  api-client/   @slj/api-client — typed fetch client used by the web app
docs/
  plan/         the plan: architecture, ADRs, stories, tracker and execution log
  runbooks/     operational runbooks (index in docs/runbooks/README.md)
legacy/
  prototype/    the earlier Next.js prototype, kept as reference until R1 ends
```

## How work is done

- Every change is a story in [`docs/plan/stories`](docs/plan/stories), executed in order with the `/run-stories` command ([`docs/plan/EXECUTOR_PROMPT.md`](docs/plan/EXECUTOR_PROMPT.md)) and tracked with `python3 docs/plan/tools/tracker.py summary`.
- Commits follow Conventional Commits and end with the story ID, for example `feat(api): add onboarding endpoint (S-R0-025)`; commitlint and the pre-commit hook enforce this.
- A story is done when it meets the [Definition of Done](docs/plan/04_REPO_STRUCTURE_AND_CONVENTIONS.md#9-definition-of-ready-and-definition-of-done).

## Environments and deploy

| Environment  | Where                            | State                                                                                                                     |
| ------------ | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `dev`        | your machine (`pnpm dev`)        | works today                                                                                                               |
| `test`       | `pnpm test` and CI               | works today                                                                                                               |
| `preview`    | Cloudflare, per pull request     | not configured: needs the Cloudflare account (S-R0-036), environment config (S-R0-037) and the deploy workflow (S-R0-038) |
| `production` | Cloudflare, deployed from `main` | not configured: same three stories                                                                                        |

Once S-R0-038 lands, every merge to `main` deploys to production automatically. Nothing deploys today.

## Safety rules

The product must never:

- invent apartment listings;
- invent apartment availability;
- invent external prices;
- claim a property is verified when it is not;
- claim an external action happened when no integration performed it;
- store passwords or payment card numbers;
- let raw AI output bypass validation;
- use AI for calculations that application code can do reliably.

## Licence

Proprietary. All rights reserved; see [`LICENSE`](LICENSE).
