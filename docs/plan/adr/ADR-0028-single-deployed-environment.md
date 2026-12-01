# ADR-0028 — One deployed environment

**TL;DR**
1. The app runs as **one** Cloudflare Worker, `slj-production`, with **one** D1 database, `slj-prod`.
2. The `preview` environment (Worker and database `slj-preview`) is removed from the code and the deploy workflow.
3. `main` deploys automatically after CI passes; a manual run can redeploy `main` only.
4. Unmerged work is tried locally (`pnpm dev`, `pnpm test`, `pnpm e2e`) and in CI.
5. A second hosted environment comes back when real traffic justifies it (triggers below). Reversal cost S.

| Field | Value |
|---|---|
| Status | Accepted (2026-12-01) |
| Deciders | Founder |
| Supersedes | The `preview` rows of ADR-0003 and of `08_HOSTING_AND_SCALING_LADDER.md` |
| Related | ADR-0003, ADR-0009, ADR-0024, S-R0-037, S-R0-038, S-R0-042 |
| Amended by | ADR-0029 (2026-12-01): the landing page is a second, static Worker. The app is still one Worker with one database. ADR-0030 (2026-12-01): pull requests get preview links as non-live versions of the same Workers |

## Context

S-R0-037 created two hosted environments, `preview` and `production`, each with its own Worker, D1 database, Worker secrets and Google callback URL. Before the first real user, the second copy doubles the setup (secrets, Sentry DSNs, Google URLs, database migrations, smoke checks) without protecting anyone: there is no traffic to protect yet, and every pull request already runs the full test suite and a browser smoke test in CI.

## Decision

1. Keep the `production` environment in `apps/api/wrangler.jsonc`; delete `env.preview`. The top-level config stays local development and tests only.
2. `.github/workflows/deploy.yml` always targets `production`; the `environment` input and the `PRODUCTION_URL` GitHub variable are gone (the smoke check reads the URL that `wrangler deploy` prints). A manual run is refused for any branch other than `main`.
3. `TEST_SUPPORT_TOKEN` stays in the top-level `vars` only. Named environments do not inherit `vars`, so it never reaches the deployed Worker, and `parseEnv` refuses it in a hosted environment anyway.
4. `ENVIRONMENT` keeps the value `preview` in its schema, so a preview environment can come back without a code change. `GET /api/v1/health?boom=1` still throws only in `preview`, so it does nothing on the live app.

## Consequences

**Good:** one set of secrets, one Google callback URL, one database to migrate and back up, one place to look in Sentry and the Cloudflare logs.

**Bad:** a branch cannot be tried on Cloudflare before it merges; a bad merge reaches users directly (the automatic smoke check and rollback, and the runbook, are the safety net). Database migrations get no rehearsal on a hosted copy.

**Bad (spikes):** the R0 trials that need a hosted, signed-in app (S-R0-043 CPU measurement, S-R0-047 web push) now run on the live app, including their temporary routes; remove those routes straight after each trial.

**Neutral:** the former `slj-preview` Worker and database are deleted by hand in the Cloudflare dashboard.

## When to add a second environment

Add `staging` (own Worker, D1, secrets and Google callback URL) when any one is true:

- people other than the team use the app every week;
- a migration needs a rehearsal on real-sized data;
- a change can only be checked on Cloudflare (for example Workers AI, Queues or push delivery).

How: copy the `production` block in `wrangler.jsonc` under a new name, create its D1 database, set its Worker secrets, add its callback URL to the Google client, and give the deploy workflow a `workflow_dispatch` input for it.

## Reversal cost

S: about an hour of config plus the account chores above.
