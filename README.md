# Student Life Journey

A relocation companion for students moving to a new city: it turns your route, dates, budget and housing situation into the one thing to do next, with deterministic money and date maths and an AI concierge on top. The promise: **know what to do next**, without invented listings or prices.

## Status

Release **R0 (walking skeleton)** is built and deployed: Google sign-in, onboarding and the dashboard, with CI, automatic deploys and error tracking code. Some R0 checks and trials are deferred, and work moves to **R1 (core promise)**. The public **landing page** (`apps/site`) is live at <https://slj-site.landed.workers.dev>; its opening animation is still to come. What is open is listed in [`PROGRESS_LOG.md`](PROGRESS_LOG.md). Each story keeps its own record (section 12 of the story file); [`docs/plan/EXECUTION_LOG.md`](docs/plan/EXECUTION_LOG.md) is the ledger, and the steps only a person can do are in [`docs/human-tasks/`](docs/human-tasks/README.md).

## Quick start

Prerequisites: **Node 24** and **pnpm 12** (the exact versions are pinned in `mise.toml` and `.node-version`).

```bash
pnpm install
cp apps/api/.dev.vars.example apps/api/.dev.vars
pnpm --filter @slj/api db:migrate:local
pnpm dev
```

Open <http://localhost:5173>. The web app (Vite) proxies `/api` to the API Worker on <http://localhost:8787>.

**Website.** `pnpm dev:site` serves it on <http://localhost:4321>; its buttons lead to the local web app. It needs no database or secrets. Pages: Home, How it works, Destinations, City guides, Pricing and Resources; the plan for growing them is [`docs/plan/site/WEBSITE_PLAN.md`](docs/plan/site/WEBSITE_PLAN.md). The opening animation has its own brief: [`apps/site/ANIMATION.md`](apps/site/ANIMATION.md).

**Signing in locally.** With a Google OAuth client in `apps/api/.dev.vars`, use **Continue with Google**. Without one, use the development-only session endpoint: open the browser console on <http://localhost:5173> and run

```js
await fetch("/api/test/session", {
  method: "POST",
  headers: { "content-type": "application/json", "x-test-support-token": "local-test-token" },
  body: JSON.stringify({ email: "you@example.com", name: "Your Name" }),
});
location.assign("/dashboard");
```

You land on onboarding; after two steps you reach the dashboard. The endpoint exists only when `ENVIRONMENT` is `dev` or `test`, and the deployed Worker refuses to start if `TEST_SUPPORT_TOKEN` is set.

## Commands

Run from the repository root.

| Command                                   | What it does                                                                                                     |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`                                | API Worker (`wrangler dev`, port 8787) and web app (Vite, port 5173) together                                    |
| `pnpm dev:site`                           | Landing page (Astro, port 4321)                                                                                  |
| `pnpm build`                              | Builds the web app, dry-runs the Worker bundle and builds the landing page (nothing is deployed)                 |
| `pnpm typecheck`                          | TypeScript in every package                                                                                      |
| `pnpm lint`                               | ESLint over the repository                                                                                       |
| `pnpm format` / `pnpm format:check`       | Prettier write / check                                                                                           |
| `pnpm test`                               | Unit and integration tests in every package (API tests run on the Workers runtime with a local D1)               |
| `pnpm e2e`                                | Browser tests for the app and the landing page (once: `pnpm --filter @slj/web exec playwright install chromium`) |
| `pnpm depcruise`                          | Dependency boundary rules                                                                                        |
| `pnpm --filter @slj/api seed:dev`         | Seeds the demo mover "Alex" (plan, tasks, housing options) into a running `pnpm dev`; dev and test only          |
| `pnpm --filter @slj/api db:migrate:local` | Applies D1 migrations to the local database                                                                      |
| `pnpm --filter @slj/api db:generate`      | Generates a migration from the Drizzle schema                                                                    |

CI (`.github/workflows/ci.yml`) runs format, lint, types, boundaries, tests, build, the browser smoke test, a production dependency audit and a secret scan on every pull request.

## Repository map

```text
apps/
  api/          @slj/api — Hono API on a Cloudflare Worker, D1 via Drizzle, Better Auth
  web/          @slj/web — Vite + React single-page app (also served by the Worker as static assets)
  site/         @slj/site — public landing page: static Astro site, its own Worker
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

| Environment  | Where                                                | How it is deployed                                 |
| ------------ | ---------------------------------------------------- | -------------------------------------------------- |
| `dev`        | your machine (`pnpm dev`, `pnpm dev:site`)           | not deployed                                       |
| `test`       | `pnpm test`, `pnpm e2e` and CI                       | not deployed                                       |
| `production` | Cloudflare Worker `slj-production` with D1 (the app) | automatically, after CI passes on a push to `main` |
| `production` | Cloudflare Worker `slj-site` (the landing page)      | same workflow, only when `DEPLOY_SITE` is `true`   |

Signed-out visitors who open the app's `/`, and people who sign out, are sent to the landing page. Its address is the build-time variable `VITE_SITE_URL` (default `https://slj-site.landed.workers.dev`; the repository variable of the same name is optional). `/signin` always stays the sign-in page, and the landing page's "open the app" links point at it.

One Worker serves both the web app and the API ([ADR-0028](docs/plan/adr/ADR-0028-single-deployed-environment.md)). The landing page is a second, static Worker with no database or secrets ([ADR-0029](docs/plan/adr/ADR-0029-landing-page-worker.md)). It publishes with each deploy of `main` while the repository variable `DEPLOY_SITE` is `true`. Each pull request from a branch of this repository also gets preview links ([ADR-0030](docs/plan/adr/ADR-0030-pull-request-previews.md)). The app preview uses the production database and cannot sign in or apply migrations, so try those changes locally. Deploy, rollback, restore and secrets are in [`docs/runbooks/deploy-and-rollback.md`](docs/runbooks/deploy-and-rollback.md).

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
