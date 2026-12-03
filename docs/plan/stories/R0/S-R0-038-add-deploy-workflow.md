# S-R0-038 — Add deploy workflow

**Status:** DONE* · done* · commit `8f975f7959` · PR https://github.com/alpeshrpatel/student-life-journey/pull/10   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R0 |
| Epic | Platform Runtime |
| Type | infra |
| Size | M (≤half day) |
| Priority | P0 |
| Depends on | S-R0-031, S-R0-037 |
| Blocks | S-R0-040, S-R0-041, S-R0-042, S-R0-043, S-R0-044, S-R0-047 |
| Executor tier | Tier-3 — production pipeline touching live database migrations |
| Platforms | backend, web |
| Parallel-safe with | S-R0-032 to S-R0-035 |

## 1. Why
Every merge to `main` must reach production the same way: build, migrate, deploy, smoke-check. No manual deploys.

## 2. Context pack
- Relevant docs: `docs/plan/04_REPO_STRUCTURE_AND_CONVENTIONS.md` §12 (deploy table, migration rule); `docs/plan/10_RELEASE_PLAN.md` §6.
- **Files to read first:** `.github/workflows/ci.yml`, `apps/api/wrangler.jsonc`.
- **Files to create:** `.github/workflows/deploy.yml`.
- **Files to modify:** `apps/web/vite.config.ts` (define `VITE_APP_VERSION` from `process.env.GITHUB_SHA?.slice(0, 7) ?? "dev"`), `apps/api/src/http/routes/health.ts` (report `version` from a `APP_VERSION` var when set).
- **Files you must NOT touch:** CI job definitions.
- Secrets / variables: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `PRODUCTION_URL`.

## 3. Design notes
- Triggers: `workflow_run` of the `CI` workflow on branch `main` with conclusion `success`; and `workflow_dispatch` with input `environment` (`preview` or `production`, default `preview`).
- Job `deploy` (`ubuntu-latest`, `environment:` equal to the target so GitHub records deployments; `concurrency: deploy-${{ target }}` without cancel):
  1. checkout the tested commit (`github.event.workflow_run.head_sha`), pnpm and Node setup as in CI;
  2. `pnpm install --frozen-lockfile`;
  3. `pnpm build`;
  4. `pnpm --filter @slj/api exec wrangler d1 migrations apply <db> --remote --env <env>` where `<db>` is `slj-prod` or `slj-preview`;
  5. `pnpm --filter @slj/api exec wrangler deploy --env <env> --var APP_VERSION:${GITHUB_SHA::7}`;
  6. smoke: `curl -fsS "$URL/api/v1/health" | grep -q '"status":"ok"'` with up to 5 retries 5 seconds apart;
  7. on smoke failure: run `pnpm --filter @slj/api exec wrangler rollback --env <env> --message "smoke failed"` and fail the job.
- Wrangler reads `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` from the environment.
- Migrations run before the deploy; this is safe only because of the expand-then-contract rule (a migration must work with the old and the new code).
- Edge cases: no new migrations (command exits 0); two merges in quick succession (concurrency queue); a failed migration (D1 rolls it back, job fails before deploy).

## 4. Steps
1. Write `deploy.yml`; add the version plumbing.
2. Trigger it manually for `preview` → job green; preview health shows the short SHA as `version`.
3. Merge to `main` → CI passes, then deploy runs for `production` → `curl -fsS "$PRODUCTION_URL/api/v1/health"` answers.
4. Commit: `ci(repo): add deploy workflow (S-R0-038)`.

## 5. Acceptance criteria
- AC1: Given a merge to `main` with green CI, when the workflow finishes, then production serves the new version (health `version` equals the commit's short SHA).
- AC2: Given `workflow_dispatch` with `preview`, when run, then only the preview Worker and database are touched.
- AC3 (negative): Given a red CI run on `main`, when it completes, then no deploy job starts.
- AC4 (negative): Given a smoke check that fails (simulate on preview by temporarily pointing the smoke URL at a wrong path), when the job runs, then it executes the rollback step and ends red.

## 6. Tests to write
N/A — pipeline; verified by runs.

## 7. Verification commands
```bash
gh run list --workflow deploy.yml --limit 3                  # expected: latest run success
curl -fsS "$PRODUCTION_URL/api/v1/health"                    # expected: {"status":"ok","version":"<sha>",…}
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR/.env.example updated if relevant
- [ ] Safety rules (spec §23) not violated

## 9. Stop conditions
- `wrangler rollback` has different syntax or needs interactive confirmation in CI (claim V-10): stop and report; do not remove the rollback step — replace it with redeploying the previous commit.
- The API token lacks a permission: report the exact error; do not broaden the token beyond Workers and D1.

## 10. Rollback / undo note
Disable the workflow in GitHub; production stays on the last deployed version.

## 11. Out of scope
Sentry release upload (`S-R0-040`); backups (`S-R2-025`); staged or gradual deployments.

## 12. Execution record

_Migrated from the old execution log on 2026-12-02. Entries written from now on follow the template in `docs/plan/EXECUTOR_PROMPT.md` (section G)._

- **Result:** DONE*
- **When:** 2026-12-01T09:12Z · **Tier / size:** 3 / M · **Branch:** `exec/batch-05-r0`
- **Code commit:** `8f975f7959` — `ci(repo): add deploy workflow (S-R0-038)`
- **Size of change:** 4 files changed, 127 insertions(+), 3 deletions(-); main areas: `.github/workflows/deploy.yml`
- **What changed:**
  - `deploy.yml`: production after green CI on a push to `main`; preview or production by hand; build, migrate, deploy, smoke check, rollback on a failed check.
  - `/api/v1/health` reports `APP_VERSION` when set; the web build takes its version from `GITHUB_SHA`.
- **Verification:**
  | Command | Result |
  |---|---|
  | `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm depcruise` | pass |
  | `pnpm test` | domain 26, contracts 7, api-client 15, web 151, api 105 passed |
  | `GITHUB_SHA=… pnpm build` | short SHA present in the web bundle |
  | By hand, at the founder's request: remote migrations and `wrangler deploy --env preview` | 2 migrations applied; Worker deployed; `/` answers 200; API answers 500 because no Worker secrets are set |
  | `actionlint` | not run (not installed); the workflow itself has not run yet |
- **Acceptance criteria:** AC1 NOT RUNNABLE LOCALLY — needs the merge to `main` · AC2 NOT RUNNABLE LOCALLY — GitHub offers manual runs only once the workflow is on `main` · AC3 NOT RUNNABLE LOCALLY — enforced by the job condition, unproven until a red run · AC4 NOT RUNNABLE LOCALLY — needs a deliberate failing run on preview
- **Deviations:** (1) The job also requires the CI run to be a `push` from this repository: `workflow_run` fires for pull requests too, including a fork's branch named `main`. (2) The commit comes from `git rev-parse HEAD`, not `GITHUB_SHA`, which in `workflow_run` is not necessarily the tested commit. (3) `wrangler rollback` gets `--yes` so it cannot wait for a prompt. (4) Cloudflare secrets are passed only to the migrate, deploy and rollback steps. (5) The preview URL for the smoke check is read from the deploy output (only `PRODUCTION_URL` exists as a variable). (6) Two tests added in `apps/api/test/health.test.ts`.
- **Follow-ups for the founder:** set the three Worker secrets for preview and production before merging; add the two `workers.dev` callback URLs to the Google client; run AC1 to AC4 after the merge; README "Environments and deploy" and `docs/BOARD.md` are out of date; consider limiting the `production` GitHub environment to `main`, because a manual run can deploy any branch.

### History
- 2026-12-02 — record migrated from the old execution log
