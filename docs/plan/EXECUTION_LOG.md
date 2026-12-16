# Execution log

**TL;DR**
1. A ledger, nothing more: one row per story the executor touched, grouped by batch. The record of each story (what changed, why, evidence, follow-ups) lives in **the story file, section 12**; the title below links to it.
2. Status words: `done` = merged to `main` · `in review` = its pull request is open · `pr pending` = committed on the batch branch, PR not opened · `blocked` · `in progress`. A trailing `*` means the story is `DONE*`: an acceptance criterion still needs a human, an account or a deployment (see its record).
3. Human tasks (accounts, consoles, reviews) are listed at the bottom, each with a guide in `docs/human-tasks/`.
4. Do not edit by hand. `python3 docs/plan/tools/tracker.py render` regenerates this file; `tracker.py set`, `batch-new` and `pr` update it as they run.
5. Planner feedback ("Plan issues") is in `docs/plan/PLAN_ISSUES.md`. The overall picture is in the repository's `PROGRESS_LOG.md`.

---

## Batch 01 — R0 — branch `exec/batch-01-r0` — base `Architecture` — PR: https://github.com/alpeshrpatel/student-life-journey/pull/2

| Story | Title | Status | Commit | PR | Date |
|---|---|---|---|---|---|
| S-R0-001 | [Archive prototype under legacy](stories/R0/S-R0-001-archive-prototype-under-legacy.md) | done | `1eadc09ea9` | [#2](https://github.com/alpeshrpatel/student-life-journey/pull/2) | 2026-11-20 |
| S-R0-002 | [Initialise pnpm workspace root](stories/R0/S-R0-002-initialise-pnpm-workspace-root.md) | done | `bd5e8e5974` | [#2](https://github.com/alpeshrpatel/student-life-journey/pull/2) | 2026-11-20 |
| S-R0-003 | [Add lint and format toolchain](stories/R0/S-R0-003-add-lint-and-format-toolchain.md) | done | `ab87151cd2` | [#2](https://github.com/alpeshrpatel/student-life-journey/pull/2) | 2026-11-20 |
| S-R0-004 | [Create domain package with date math](stories/R0/S-R0-004-create-domain-package-with-date-math.md) | done | `3371d9acdb` | [#2](https://github.com/alpeshrpatel/student-life-journey/pull/2) | 2026-11-20 |
| S-R0-005 | [Create contracts package with error codes](stories/R0/S-R0-005-create-contracts-package-with-error-codes.md) | done | `f13f9afde0` | [#2](https://github.com/alpeshrpatel/student-life-journey/pull/2) | 2026-11-20 |
| S-R0-006 | [Scaffold API Worker with health route](stories/R0/S-R0-006-scaffold-api-worker-with-health-route.md) | done | `b6461e98c6` | [#2](https://github.com/alpeshrpatel/student-life-journey/pull/2) | 2026-11-20 |
| S-R0-007 | [Add configuration module with flags](stories/R0/S-R0-007-add-configuration-module-with-flags.md) | done | `262da8479b` | [#2](https://github.com/alpeshrpatel/student-life-journey/pull/2) | 2026-11-20 |
| S-R0-008 | [Add error envelope and request IDs](stories/R0/S-R0-008-add-error-envelope-and-request-ids.md) | done | `d5791fe532` | [#2](https://github.com/alpeshrpatel/student-life-journey/pull/2) | 2026-11-20 |
| S-R0-009 | [Add structured request logging](stories/R0/S-R0-009-add-structured-request-logging.md) | done | `1519f77ad4` | [#2](https://github.com/alpeshrpatel/student-life-journey/pull/2) | 2026-11-20 |
| S-R0-010 | [Add D1 database with Drizzle](stories/R0/S-R0-010-add-d1-database-with-drizzle.md) | done | `7bf7320a06` | [#2](https://github.com/alpeshrpatel/student-life-journey/pull/2) | 2026-11-20 |
| S-R0-012 | [Generate Better Auth schema migration](stories/R0/S-R0-012-generate-better-auth-schema-migration.md) | done | `3bcd997dab` | [#2](https://github.com/alpeshrpatel/student-life-journey/pull/2) | 2026-11-20 |
| S-R0-016 | [Scaffold web app with Vite](stories/R0/S-R0-016-scaffold-web-app-with-vite.md) | done | `6444d9ff1f` | [#2](https://github.com/alpeshrpatel/student-life-journey/pull/2) | 2026-11-20 |
| S-R0-017 | [Add Tide design tokens](stories/R0/S-R0-017-add-tide-design-tokens.md) | done | `131b4eac71` | [#2](https://github.com/alpeshrpatel/student-life-journey/pull/2) | 2026-11-20 |
| S-R0-018 | [Build Button and Tag primitives](stories/R0/S-R0-018-build-button-and-tag-primitives.md) | done | `93ce326ec1` | [#2](https://github.com/alpeshrpatel/student-life-journey/pull/2) | 2026-11-20 |
| S-R0-019 | [Build Field and Input primitives](stories/R0/S-R0-019-build-field-and-input-primitives.md) | done | `abc7775bd3` | [#2](https://github.com/alpeshrpatel/student-life-journey/pull/2) | 2026-11-20 |
| S-R0-020 | [Add i18n scaffolding](stories/R0/S-R0-020-add-i18n-scaffolding.md) | done | `e68c439b6d` | [#2](https://github.com/alpeshrpatel/student-life-journey/pull/2) | 2026-11-20 |
| S-R0-024 | [Add relocation profile table and repository](stories/R0/S-R0-024-add-relocation-profile-table-and-repository.md) | done | `318bc24327` | [#2](https://github.com/alpeshrpatel/student-life-journey/pull/2) | 2026-11-20 |
| S-R0-026 | [Compute first priority in domain](stories/R0/S-R0-026-compute-first-priority-in-domain.md) | done | `2158cf0b72` | [#2](https://github.com/alpeshrpatel/student-life-journey/pull/2) | 2026-11-20 |
| S-R0-031 | [Add CI workflow](stories/R0/S-R0-031-add-ci-workflow.md) | done* | `dbc97ceb18` | [#2](https://github.com/alpeshrpatel/student-life-journey/pull/2) | 2026-11-20 |
| S-R0-032 | [Add dependency boundary checks](stories/R0/S-R0-032-add-dependency-boundary-checks.md) | done | `d37cd66db5` | [#2](https://github.com/alpeshrpatel/student-life-journey/pull/2) | 2026-11-20 |
| S-R0-033 | [Add commit hooks and commit linting](stories/R0/S-R0-033-add-commit-hooks-and-commit-linting.md) | done | `8ca1e1d674` | [#2](https://github.com/alpeshrpatel/student-life-journey/pull/2) | 2026-11-20 |

## Batch 02 — R0 — branch `claude/project-thread-j864y6` — base `exec/batch-01-r0` — PR: https://github.com/alpeshrpatel/student-life-journey/pull/4

| Story | Title | Status | Commit | PR | Date |
|---|---|---|---|---|---|
| S-R0-013 | [Mount Better Auth with Google](stories/R0/S-R0-013-mount-better-auth-with-google.md) | done | `277c867cd5` | [#4](https://github.com/alpeshrpatel/student-life-journey/pull/4) | 2026-11-30 |
| S-R0-014 | [Add session guard and me endpoint](stories/R0/S-R0-014-add-session-guard-and-me-endpoint.md) | done | `a67bc17016` | [#4](https://github.com/alpeshrpatel/student-life-journey/pull/4) | 2026-11-30 |
| S-R0-015 | [Add test-only session endpoint](stories/R0/S-R0-015-add-test-only-session-endpoint.md) | done | `388a9b2b20` | [#4](https://github.com/alpeshrpatel/student-life-journey/pull/4) | 2026-11-30 |
| S-R0-021 | [Create typed API client package](stories/R0/S-R0-021-create-typed-api-client-package.md) | done | `c6259e7747` | [#4](https://github.com/alpeshrpatel/student-life-journey/pull/4) | 2026-11-30 |
| S-R0-022 | [Add session provider and route guards](stories/R0/S-R0-022-add-session-provider-and-route-guards.md) | done | `e48089d8af` | [#4](https://github.com/alpeshrpatel/student-life-journey/pull/4) | 2026-11-30 |
| S-R0-025 | [Add onboarding endpoint](stories/R0/S-R0-025-add-onboarding-endpoint.md) | done | `27b122f914` | [#4](https://github.com/alpeshrpatel/student-life-journey/pull/4) | 2026-11-30 |
| S-R0-027 | [Add dashboard endpoint](stories/R0/S-R0-027-add-dashboard-endpoint.md) | done | `6f40aab319` | [#4](https://github.com/alpeshrpatel/student-life-journey/pull/4) | 2026-11-30 |
| S-R0-028 | [Build app shell with navigation](stories/R0/S-R0-028-build-app-shell-with-navigation.md) | done | `19ee1f7372` | [#4](https://github.com/alpeshrpatel/student-life-journey/pull/4) | 2026-11-30 |
| S-R0-029 | [Build minimal onboarding wizard](stories/R0/S-R0-029-build-minimal-onboarding-wizard.md) | done | `6086667f46` | [#4](https://github.com/alpeshrpatel/student-life-journey/pull/4) | 2026-11-30 |
| S-R0-035 | [Add security headers and CSRF checks](stories/R0/S-R0-035-add-security-headers-and-csrf-checks.md) | done | `2e1053821b` | [#4](https://github.com/alpeshrpatel/student-life-journey/pull/4) | 2026-11-30 |
| S-R0-041 | [Write README and runbook index](stories/R0/S-R0-041-write-readme-and-runbook-index.md) | done | `f4b83aabc7` | [#4](https://github.com/alpeshrpatel/student-life-journey/pull/4) | 2026-11-30 |

## Batch 03 — R0 — branch `claude/project-thread-n0mmwj` — base `exec/batch-01-r0` — PR: https://github.com/alpeshrpatel/student-life-journey/pull/3

| Story | Title | Status | Commit | PR | Date |
|---|---|---|---|---|---|
| S-R0-046 | [Mark legacy specs as superseded](stories/R0/S-R0-046-mark-legacy-specs-as-superseded.md) | done | `b08192c3f8` | [#3](https://github.com/alpeshrpatel/student-life-journey/pull/3) | 2026-11-30 |

## Batch 04 — R0 — branch `exec/batch-04-r0` — base `main` — PR: https://github.com/alpeshrpatel/student-life-journey/pull/9

| Story | Title | Status | Commit | PR | Date |
|---|---|---|---|---|---|
| S-R0-023 | [Build sign-in screen](stories/R0/S-R0-023-build-sign-in-screen.md) | done | `55742ee05a` | [#9](https://github.com/alpeshrpatel/student-life-journey/pull/9) | 2026-12-01 |
| S-R0-030 | [Build dashboard hero with priority](stories/R0/S-R0-030-build-dashboard-hero-with-priority.md) | done | `634c1fcab5` | [#9](https://github.com/alpeshrpatel/student-life-journey/pull/9) | 2026-12-01 |

## Batch 05 — R0 — branch `exec/batch-05-r0` — base `main` — PR: https://github.com/alpeshrpatel/student-life-journey/pull/10

| Story | Title | Status | Commit | PR | Date |
|---|---|---|---|---|---|
| S-R0-038 | [Add deploy workflow](stories/R0/S-R0-038-add-deploy-workflow.md) | done* | `8f975f7959` | [#10](https://github.com/alpeshrpatel/student-life-journey/pull/10) | 2026-12-01 |

## Batch 06 — R0 — branch `exec/batch-06-r0` — base `main` — PR: https://github.com/alpeshrpatel/student-life-journey/pull/11

| Story | Title | Status | Commit | PR | Date |
|---|---|---|---|---|---|
| S-R0-034 | [Add Playwright smoke journey](stories/R0/S-R0-034-add-playwright-smoke-journey.md) | done | `9043b5fa89` | [#11](https://github.com/alpeshrpatel/student-life-journey/pull/11) | 2026-12-01 |
| S-R0-040 | [Add Sentry to API and web](stories/R0/S-R0-040-add-sentry-to-api-and-web.md) | done* | `4fe523f679` | [#11](https://github.com/alpeshrpatel/student-life-journey/pull/11) | 2026-12-01 |
| S-R0-042 | [Write deploy and rollback runbook](stories/R0/S-R0-042-write-deploy-and-rollback-runbook.md) | done | `663f691f0a` | [#11](https://github.com/alpeshrpatel/student-life-journey/pull/11) | 2026-12-01 |
| S-R0-043 | [Measure Worker CPU for streaming](stories/R0/S-R0-043-measure-worker-cpu-for-streaming.md) | blocked | — | — | 2026-12-01 |
| S-R0-044 | [Prove Capacitor Google sign-in](stories/R0/S-R0-044-prove-capacitor-google-sign-in.md) | blocked | — | — | 2026-12-01 |
| S-R0-047 | [Prove Web Push from Worker](stories/R0/S-R0-047-prove-web-push-from-worker.md) | blocked | — | — | 2026-12-01 |

## Batch 07 — R1 — branch `claude/project-thread-alhquk` — base `main` — PR: https://github.com/alpeshrpatel/student-life-journey/pull/19

| Story | Title | Status | Commit | PR | Date |
|---|---|---|---|---|---|
| S-R1-001 | [Add Money value object](stories/R1/S-R1-001-add-money-value-object.md) | done | `d494d38629` | [#19](https://github.com/alpeshrpatel/student-life-journey/pull/19) | 2026-12-01 |
| S-R1-002 | [Port housing cost calculators](stories/R1/S-R1-002-port-housing-cost-calculators.md) | done | `8d59844b11` | [#19](https://github.com/alpeshrpatel/student-life-journey/pull/19) | 2026-12-01 |
| S-R1-003 | [Add affordability verdict rules](stories/R1/S-R1-003-add-affordability-verdict-rules.md) | done | `ba385ae467` | [#19](https://github.com/alpeshrpatel/student-life-journey/pull/19) | 2026-12-01 |
| S-R1-004 | [Add listing risk checklist rules](stories/R1/S-R1-004-add-listing-risk-checklist-rules.md) | done | `6c6acff7ee` | [#19](https://github.com/alpeshrpatel/student-life-journey/pull/19) | 2026-12-01 |
| S-R1-025 | [Add housing evaluate endpoint](stories/R1/S-R1-025-add-housing-evaluate-endpoint.md) | done | `8c297be466` | [#19](https://github.com/alpeshrpatel/student-life-journey/pull/19) | 2026-12-01 |
| S-R1-065 | [Add query keys and config hook](stories/R1/S-R1-065-add-query-keys-and-config-hook.md) | done | `da432c716f` | [#19](https://github.com/alpeshrpatel/student-life-journey/pull/19) | 2026-12-01 |
| S-R1-066 | [Build segmented control and chips](stories/R1/S-R1-066-build-segmented-control-and-chips.md) | done | `ecb820bb74` | [#19](https://github.com/alpeshrpatel/student-life-journey/pull/19) | 2026-12-01 |
| S-R1-068 | [Build toast and banner](stories/R1/S-R1-068-build-toast-and-banner.md) | done | `c29f1bbf56` | [#19](https://github.com/alpeshrpatel/student-life-journey/pull/19) | 2026-12-01 |
| S-R1-069 | [Build state blocks](stories/R1/S-R1-069-build-state-blocks.md) | done | `64af2d22b4` | [#19](https://github.com/alpeshrpatel/student-life-journey/pull/19) | 2026-12-01 |
| S-R1-075 | [Build housing evaluate form](stories/R1/S-R1-075-build-housing-evaluate-form.md) | done | `393218dbc8` | [#19](https://github.com/alpeshrpatel/student-life-journey/pull/19) | 2026-12-01 |
| S-R1-076 | [Build housing result panel](stories/R1/S-R1-076-build-housing-result-panel.md) | done* | `6a908ed9c3` | [#19](https://github.com/alpeshrpatel/student-life-journey/pull/19) | 2026-12-01 |

## Batch 08 — R1 — branch `claude/project-thread-alhquk-plan` — base `claude/project-thread-alhquk` — PR: https://github.com/alpeshrpatel/student-life-journey/pull/20

| Story | Title | Status | Commit | PR | Date |
|---|---|---|---|---|---|
| S-R1-005 | [Define task and plan types](stories/R1/S-R1-005-define-task-and-plan-types.md) | done | `0483b93a69` | [#20](https://github.com/alpeshrpatel/student-life-journey/pull/20) | 2026-11-20 |
| S-R1-006 | [Implement journey phase state](stories/R1/S-R1-006-implement-journey-phase-state.md) | done | `d98ba3cb7a` | [#20](https://github.com/alpeshrpatel/student-life-journey/pull/20) | 2026-11-20 |
| S-R1-007 | [Implement priority specifications](stories/R1/S-R1-007-implement-priority-specifications.md) | done | `e8bd3f8df3` | [#20](https://github.com/alpeshrpatel/student-life-journey/pull/20) | 2026-11-20 |
| S-R1-008 | [Author baseline task templates](stories/R1/S-R1-008-author-baseline-task-templates.md) | done | `0056a5f63e` | [#20](https://github.com/alpeshrpatel/student-life-journey/pull/20) | 2026-11-20 |
| S-R1-009 | [Implement baseline plan builder](stories/R1/S-R1-009-implement-baseline-plan-builder.md) | done | `b1727f4bd4` | [#20](https://github.com/alpeshrpatel/student-life-journey/pull/20) | 2026-11-20 |
| S-R1-010 | [Add late-arrival plan rules](stories/R1/S-R1-010-add-late-arrival-plan-rules.md) | done | `b67b960199` | [#20](https://github.com/alpeshrpatel/student-life-journey/pull/20) | 2026-11-20 |
| S-R1-011 | [Implement plan reconciliation](stories/R1/S-R1-011-implement-plan-reconciliation.md) | done | `58899252b7` | [#20](https://github.com/alpeshrpatel/student-life-journey/pull/20) | 2026-11-20 |
| S-R1-013 | [Add atomic batch unit of work](stories/R1/S-R1-013-add-atomic-batch-unit-of-work.md) | done | `fd358ca509` | [#20](https://github.com/alpeshrpatel/student-life-journey/pull/20) | 2026-11-20 |
| S-R1-012 | [Add task and plan tables](stories/R1/S-R1-012-add-task-and-plan-tables.md) | done | `6ea512ede2` | [#20](https://github.com/alpeshrpatel/student-life-journey/pull/20) | 2026-11-20 |
| S-R1-014 | [Add outbox table and event bus](stories/R1/S-R1-014-add-outbox-table-and-event-bus.md) | done | `e75b654aac` | [#20](https://github.com/alpeshrpatel/student-life-journey/pull/20) | 2026-11-20 |
| S-R1-016 | [Add idempotency middleware](stories/R1/S-R1-016-add-idempotency-middleware.md) | done | `b8088b0f5a` | [#20](https://github.com/alpeshrpatel/student-life-journey/pull/20) | 2026-11-20 |
| S-R1-017 | [Generate baseline plan at onboarding](stories/R1/S-R1-017-generate-baseline-plan-at-onboarding.md) | done | `b7952ab72e` | [#20](https://github.com/alpeshrpatel/student-life-journey/pull/20) | 2026-11-20 |
| S-R1-018 | [Add tasks API](stories/R1/S-R1-018-add-tasks-api.md) | done | `b9662fe61f` | [#20](https://github.com/alpeshrpatel/student-life-journey/pull/20) | 2026-11-20 |
| S-R1-019 | [Add plan API](stories/R1/S-R1-019-add-plan-api.md) | done | `30cb33b879` | [#20](https://github.com/alpeshrpatel/student-life-journey/pull/20) | 2026-11-20 |
| S-R1-020 | [Rank dashboard priorities](stories/R1/S-R1-020-rank-dashboard-priorities.md) | done | `5e9eb907dd` | [#20](https://github.com/alpeshrpatel/student-life-journey/pull/20) | 2026-11-20 |
| S-R1-067 | [Build checkbox and task row](stories/R1/S-R1-067-build-checkbox-and-task-row.md) | done | `e6ba533ba4` | [#20](https://github.com/alpeshrpatel/student-life-journey/pull/20) | 2026-11-20 |
| S-R1-072 | [Build dashboard screen](stories/R1/S-R1-072-build-dashboard-screen.md) | done | `b81b2ecb8d` | [#20](https://github.com/alpeshrpatel/student-life-journey/pull/20) | 2026-11-20 |
| S-R1-073 | [Build tasks screen](stories/R1/S-R1-073-build-tasks-screen.md) | done | `b5c89ea7dd` | [#20](https://github.com/alpeshrpatel/student-life-journey/pull/20) | 2026-11-20 |

## Batch 09 — R1 — branch `exec/batch-09-r1` — base `main` — PR: https://github.com/alpeshrpatel/student-life-journey/pull/27

| Story | Title | Status | Commit | PR | Date |
|---|---|---|---|---|---|
| S-R1-015 | [Add cron outbox dispatcher](stories/R1/S-R1-015-add-cron-outbox-dispatcher.md) | done* | `c7c962dc97` | [#27](https://github.com/alpeshrpatel/student-life-journey/pull/27) | 2026-12-01 |
| S-R1-021 | [Add relocation settings endpoint](stories/R1/S-R1-021-add-relocation-settings-endpoint.md) | done | `adf18763b4` | [#27](https://github.com/alpeshrpatel/student-life-journey/pull/27) | 2026-12-01 |

## Batch 10 — R2 — branch `feat/resources-experience` — base `main` — PR: https://github.com/alpeshrpatel/student-life-journey/pull/30

| Story | Title | Status | Commit | PR | Date |
|---|---|---|---|---|---|
| S-R2-063 | [Allow first-party scripts on the Resources page only](stories/R2/S-R2-063-allow-first-party-scripts-on-the-resources-page-only.md) | in review | `8105343025` | [#30](https://github.com/alpeshrpatel/student-life-journey/pull/30) | 2026-12-03 |
| S-R2-065 | [Add logo tiles to every site on the Resources page](stories/R2/S-R2-065-add-logo-tiles-to-every-site-on-the-resources-page.md) | in review* | `e6fc054d9a` | [#30](https://github.com/alpeshrpatel/student-life-journey/pull/30) | 2026-12-03 |
| S-R2-066 | [Redesign the Resources page layout](stories/R2/S-R2-066-redesign-the-resources-page-layout.md) | in review* | `302125f96d` | [#30](https://github.com/alpeshrpatel/student-life-journey/pull/30) | 2026-12-03 |
| S-R2-067 | [Add search and group filter to the Resources page](stories/R2/S-R2-067-add-search-and-group-filter-to-the-resources-page.md) | in review | `8d14e5377f` | [#30](https://github.com/alpeshrpatel/student-life-journey/pull/30) | 2026-12-03 |
| S-R2-068 | [Let visitors save sites to a shortlist on their device](stories/R2/S-R2-068-let-visitors-save-sites-to-a-shortlist-on-their-device.md) | in review | `b019725c17` | [#30](https://github.com/alpeshrpatel/student-life-journey/pull/30) | 2026-12-03 |
| S-R2-069 | [Add a "What do you need?" picker to the Resources page](stories/R2/S-R2-069-add-a-what-do-you-need-picker-to-the-resources-page.md) | in review | `734d93c5eb` | [#30](https://github.com/alpeshrpatel/student-life-journey/pull/30) | 2026-12-03 |
| S-R2-070 | [Add motion and polish to the Resources page](stories/R2/S-R2-070-add-motion-and-polish-to-the-resources-page.md) | in review* | `84cab1e7a4` | [#30](https://github.com/alpeshrpatel/student-life-journey/pull/30) | 2026-12-03 |
| S-R2-071 | [Check the Resources links automatically every week](stories/R2/S-R2-071-check-the-resources-links-automatically-every-week.md) | in review* | `e6502f8469` | [#30](https://github.com/alpeshrpatel/student-life-journey/pull/30) | 2026-12-03 |
| S-R2-072 | [Add a quality gate for the Resources page](stories/R2/S-R2-072-add-a-quality-gate-for-the-resources-page.md) | in review | `38678e1389` | [#30](https://github.com/alpeshrpatel/student-life-journey/pull/30) | 2026-12-03 |

## Batch 11 — R1 — branch `claude/project-thread-848sv7` — base `main` — PR: https://github.com/alpeshrpatel/student-life-journey/pull/33

| Story | Title | Status | Commit | PR | Date |
|---|---|---|---|---|---|
| S-R1-022 | [Add profile preferences endpoint](stories/R1/S-R1-022-add-profile-preferences-endpoint.md) | in review | `29b36a368a` | [#33](https://github.com/alpeshrpatel/student-life-journey/pull/33) | 2026-12-04 |
| S-R1-032 | [Add age attestation and consent fields](stories/R1/S-R1-032-add-age-attestation-and-consent-fields.md) | in review | `c9174c20ab` | [#33](https://github.com/alpeshrpatel/student-life-journey/pull/33) | 2026-12-04 |
| S-R1-082 | [Add legal pages and links](stories/R1/S-R1-082-add-legal-pages-and-links.md) | in review | `e6b705da6c` | [#33](https://github.com/alpeshrpatel/student-life-journey/pull/33) | 2026-12-04 |
| S-R1-070 | [Build dialog primitive](stories/R1/S-R1-070-build-dialog-primitive.md) | in review | `c4e16deb95` | [#33](https://github.com/alpeshrpatel/student-life-journey/pull/33) | 2026-12-04 |
| S-R1-024 | [Add housing option table and API](stories/R1/S-R1-024-add-housing-option-table-and-api.md) | in review | `74dec225ef` | [#33](https://github.com/alpeshrpatel/student-life-journey/pull/33) | 2026-12-04 |
| S-R1-078 | [Build housing compare view](stories/R1/S-R1-078-build-housing-compare-view.md) | in review | `19be57b304` | [#33](https://github.com/alpeshrpatel/student-life-journey/pull/33) | 2026-12-04 |

## Batch 12 — R1 — branch `claude/project-thread-848sv7` — base `main` — PR: https://github.com/alpeshrpatel/student-life-journey/pull/34

| Story | Title | Status | Commit | PR | Date |
|---|---|---|---|---|---|
| S-R1-023 | [Add usage counters and budgets](stories/R1/S-R1-023-add-usage-counters-and-budgets.md) | in review | `dbbd175183` | [#34](https://github.com/alpeshrpatel/student-life-journey/pull/34) | 2026-12-04 |
| S-R1-033 | [Create AI package with core interfaces](stories/R1/S-R1-033-create-ai-package-with-core-interfaces.md) | in review | `8fe3c24ef3` | [#34](https://github.com/alpeshrpatel/student-life-journey/pull/34) | 2026-12-04 |
| S-R1-034 | [Add fake provider for tests](stories/R1/S-R1-034-add-fake-provider-for-tests.md) | in review | `16987f9a69` | [#34](https://github.com/alpeshrpatel/student-life-journey/pull/34) | 2026-12-04 |
| S-R1-035 | [Implement SSE stream parser](stories/R1/S-R1-035-implement-sse-stream-parser.md) | in review | `4e6100ae49` | [#34](https://github.com/alpeshrpatel/student-life-journey/pull/34) | 2026-12-04 |
| S-R1-038 | [Add retry and timeout decorator](stories/R1/S-R1-038-add-retry-and-timeout-decorator.md) | in review | `40e24ae8ab` | [#34](https://github.com/alpeshrpatel/student-life-journey/pull/34) | 2026-12-04 |
| S-R1-039 | [Add circuit breaker decorator](stories/R1/S-R1-039-add-circuit-breaker-decorator.md) | in review | `ed85ef8632` | [#34](https://github.com/alpeshrpatel/student-life-journey/pull/34) | 2026-12-04 |
| S-R1-043 | [Add prompt registry](stories/R1/S-R1-043-add-prompt-registry.md) | pr pending | `2cf24aafb9` | — | 2026-12-04 |
| S-R1-044 | [Define AI task schemas](stories/R1/S-R1-044-define-ai-task-schemas.md) | pr pending | `3f94daae12` | — | 2026-12-04 |
| S-R1-037 | [Port heuristic provider](stories/R1/S-R1-037-port-heuristic-provider.md) | pr pending | `079c14aace` | — | 2026-12-04 |
| S-R1-045 | [Implement context builder with redaction](stories/R1/S-R1-045-implement-context-builder-with-redaction.md) | pr pending | `81af2e710b` | — | 2026-12-04 |
| S-R1-046 | [Implement tool registry](stories/R1/S-R1-046-implement-tool-registry.md) | pr pending | `26b1683375` | — | 2026-12-04 |
| S-R1-048 | [Implement input guardrails](stories/R1/S-R1-048-implement-input-guardrails.md) | pr pending | `5c897af597` | — | 2026-12-04 |
| S-R1-036 | [Implement OpenAI-compatible adapter](stories/R1/S-R1-036-implement-openai-compatible-adapter.md) | pr pending | `22774c642d` | — | 2026-12-04 |
| S-R1-040 | [Add budget decorator](stories/R1/S-R1-040-add-budget-decorator.md) | pr pending | `8b03c3fbc2` | — | 2026-12-04 |
| S-R1-041 | [Add tracing decorator and call log](stories/R1/S-R1-041-add-tracing-decorator-and-call-log.md) | pr pending | `1caa15b110` | — | 2026-12-04 |
| S-R1-042 | [Implement provider factory](stories/R1/S-R1-042-implement-provider-factory.md) | pr pending | `9ce296b06a` | — | 2026-12-04 |
| S-R1-049 | [Implement output guardrails](stories/R1/S-R1-049-implement-output-guardrails.md) | pr pending | `e31323114c` | — | 2026-12-04 |
| S-R1-050 | [Implement intent router chain](stories/R1/S-R1-050-implement-intent-router-chain.md) | pr pending | `2f03c096fa` | — | 2026-12-04 |
| S-R1-051 | [Implement base agent template](stories/R1/S-R1-051-implement-base-agent-template.md) | pr pending | `73f97dc5d1` | — | 2026-12-04 |
| S-R1-052 | [Implement planning agent](stories/R1/S-R1-052-implement-planning-agent.md) | pr pending | `18e42a02ef` | — | 2026-12-05 |
| S-R1-053 | [Implement housing agent](stories/R1/S-R1-053-implement-housing-agent.md) | pr pending | `2543c8ceb8` | — | 2026-12-05 |
| S-R1-054 | [Implement listing extraction](stories/R1/S-R1-054-implement-listing-extraction.md) | pr pending | `d9e6ae6065` | — | 2026-12-05 |
| S-R1-055 | [Implement concierge agent](stories/R1/S-R1-055-implement-concierge-agent.md) | pr pending | `2b71f4b26d` | — | 2026-12-05 |
| S-R1-056 | [Implement orchestrator](stories/R1/S-R1-056-implement-orchestrator.md) | pr pending | `f7e34367cf` | — | 2026-12-05 |
| S-R1-057 | [Add conversation tables and memory](stories/R1/S-R1-057-add-conversation-tables-and-memory.md) | pr pending | `7a80a641b8` | — | 2026-12-05 |
| S-R1-062 | [Build eval harness runner](stories/R1/S-R1-062-build-eval-harness-runner.md) | pr pending | `2a82ac962a` | — | 2026-12-05 |
| S-R1-063 | [Author safety golden set](stories/R1/S-R1-063-author-safety-golden-set.md) | pr pending | `8db0cfc24b` | — | 2026-12-05 |
| S-R1-064 | [Author quality golden set](stories/R1/S-R1-064-author-quality-golden-set.md) | pr pending | `70876dd070` | — | 2026-12-05 |
| S-R1-027 | [Add geocoding provider with cache](stories/R1/S-R1-027-add-geocoding-provider-with-cache.md) | pr pending | `c5402d3d92` | — | 2026-12-05 |
| S-R1-028 | [Add places provider with cache](stories/R1/S-R1-028-add-places-provider-with-cache.md) | pr pending | `adb7b15625` | — | 2026-12-05 |
| S-R1-029 | [Add essential places endpoint](stories/R1/S-R1-029-add-essential-places-endpoint.md) | pr pending | `c1a2d6e6b9` | — | 2026-12-05 |
| S-R1-030 | [Add saved places API](stories/R1/S-R1-030-add-saved-places-api.md) | pr pending | `b2d9979eb0` | — | 2026-12-05 |
| S-R1-031 | [Add destination autocomplete endpoint](stories/R1/S-R1-031-add-destination-autocomplete-endpoint.md) | pr pending | `dbffc04415` | — | 2026-12-05 |
| S-R1-047 | [Register core deterministic tools](stories/R1/S-R1-047-register-core-deterministic-tools.md) | pr pending | `0a716ae861` | — | 2026-12-05 |
| S-R1-071 | [Build full onboarding wizard](stories/R1/S-R1-071-build-full-onboarding-wizard.md) | pr pending | `4c156ccb93` | — | 2026-12-05 |
| S-R1-079 | [Build places screen](stories/R1/S-R1-079-build-places-screen.md) | pr pending | `7cde98b584` | — | 2026-12-05 |
| S-R1-081 | [Build settings screen](stories/R1/S-R1-081-build-settings-screen.md) | pr pending | `50e3aa9db9` | — | 2026-12-05 |
| S-R1-092 | [Add dev seed script](stories/R1/S-R1-092-add-dev-seed-script.md) | pr pending | `12025d8339` | — | 2026-12-05 |
| S-R1-093 | [Delete legacy prototype](stories/R1/S-R1-093-delete-legacy-prototype.md) | blocked | — | — | 2026-12-05 |
| S-R2-009 | [Implement readiness score in domain](stories/R2/S-R2-009-implement-readiness-score-in-domain.md) | pr pending | `c1fcbec` | — | 2026-12-06 |
| S-R2-010 | [Add readiness to dashboard endpoint](stories/R2/S-R2-010-add-readiness-to-dashboard-endpoint.md) | pr pending | `c1fcbec` | — | 2026-12-06 |
| S-R2-011 | [Build readiness block and My Life grid](stories/R2/S-R2-011-build-readiness-block-and-my-life-grid.md) | pr pending | `c1fcbec` | — | 2026-12-06 |
| S-R2-018 | [Add data export endpoint](stories/R2/S-R2-018-add-data-export-endpoint.md) | pr pending | `5c8a15a` | — | 2026-12-06 |
| S-R2-019 | [Add account deletion endpoint](stories/R2/S-R2-019-add-account-deletion-endpoint.md) | pr pending | `5c8a15a` | — | 2026-12-06 |
| S-R2-020 | [Build privacy controls in settings](stories/R2/S-R2-020-build-privacy-controls-in-settings.md) | pr pending | `5c8a15a` | — | 2026-12-06 |
| S-R2-022 | [Add audit log](stories/R2/S-R2-022-add-audit-log.md) | pr pending | `5c8a15a` | — | 2026-12-06 |
| S-R2-021 | [Add retention purge job](stories/R2/S-R2-021-add-retention-purge-job.md) | pr pending | `627af02` | — | 2026-12-06 |
| S-R2-059 | [Add in-app feedback form](stories/R2/S-R2-059-add-in-app-feedback-form.md) | pr pending | `c3397a8` | — | 2026-12-06 |
| S-R2-060 | [Add account linking in settings](stories/R2/S-R2-060-add-account-linking-in-settings.md) | pr pending | `37dff01` | — | 2026-12-06 |
| S-R2-001 | [Add web app manifest and icons](stories/R2/S-R2-001-add-web-app-manifest-and-icons.md) | pr pending | `918bfd8` | — | 2026-12-06 |
| S-R2-002 | [Add service worker for app shell](stories/R2/S-R2-002-add-service-worker-for-app-shell.md) | pr pending | `918bfd8` | — | 2026-12-06 |
| S-R2-003 | [Persist query cache to IndexedDB](stories/R2/S-R2-003-persist-query-cache-to-indexeddb.md) | pr pending | `918bfd8` | — | 2026-12-06 |
| S-R2-005 | [Add offline indicator and states](stories/R2/S-R2-005-add-offline-indicator-and-states.md) | pr pending | `918bfd8` | — | 2026-12-06 |
| S-R2-006 | [Add install prompt](stories/R2/S-R2-006-add-install-prompt.md) | pr pending | `918bfd8` | — | 2026-12-06 |
| S-R1-074 | [Build plan screen](stories/R1/S-R1-074-build-plan-screen.md) | pr pending | `9560dfd` | — | 2026-12-06 |
| S-R2-033 | [Add notification table and API](stories/R2/S-R2-033-add-notification-table-and-api.md) | pr pending | `e9effc4` | — | 2026-12-06 |
| S-R2-034 | [Build notification centre](stories/R2/S-R2-034-build-notification-centre.md) | pr pending | `e9effc4` | — | 2026-12-06 |
| S-R2-035 | [Add reminder rules in domain](stories/R2/S-R2-035-add-reminder-rules-in-domain.md) | pr pending | `e9effc4` | — | 2026-12-06 |
| S-R2-036 | [Add reminder scheduler job](stories/R2/S-R2-036-add-reminder-scheduler-job.md) | pr pending | `e9effc4` | — | 2026-12-06 |
| S-R2-007 | [Run housing math offline](stories/R2/S-R2-007-run-housing-math-offline.md) | pr pending | `d1beba6` | — | 2026-12-06 |
| S-R1-089 | [Add core journey E2E](stories/R1/S-R1-089-add-core-journey-e2e.md) | pr pending | `662e712` | — | 2026-12-06 |
| S-R1-090 | [Add accessibility checks to E2E](stories/R1/S-R1-090-add-accessibility-checks-to-e2e.md) | pr pending | `12b3e2a` | — | 2026-12-15 |

## Direct work (outside batches)

| Story | Title | Status | Commit | PR | Date |
|---|---|---|---|---|---|
| S-R2-056 | [Scaffold marketing site](stories/R2/S-R2-056-scaffold-marketing-site.md) | done* | `f8dbf7ae7a` | [#13](https://github.com/alpeshrpatel/student-life-journey/pull/13) | 2026-12-01 |
| S-R2-057 | [Build landing page](stories/R2/S-R2-057-build-landing-page.md) | done* | `acbfb0d9ca` | [#13](https://github.com/alpeshrpatel/student-life-journey/pull/13) | 2026-12-01 |
| S-R0-037 | [Configure preview and production environments](stories/R0/S-R0-037-configure-preview-and-production-environments.md) | done | `630f7aa277` | [#8](https://github.com/alpeshrpatel/student-life-journey/pull/8) | 2026-12-01 |

## Human tasks

Guides and the index: [`docs/human-tasks/`](../human-tasks/README.md). Open ones are listed in the repository's `PROGRESS_LOG.md`.

| Task | Title | Status | Guide |
|---|---|---|---|
| S-R0-011 | Create Google OAuth web client | human task · done | [S-R0-011.md](../human-tasks/S-R0-011.md) |
| S-R0-036 | Create Cloudflare account and databases | human task · done | [S-R0-036.md](../human-tasks/S-R0-036.md) |
| S-R0-039 | Create Sentry project | human task · done | [S-R0-039.md](../human-tasks/S-R0-039.md) |
| S-R0-045 | Verify production walking skeleton | human task · ready | [S-R0-045.md](../human-tasks/S-R0-045.md) |
| S-R1-026 | Create Geoapify API key | human task · ready | [S-R1-026.md](../human-tasks/S-R1-026.md) |
| S-R1-083 | Create PostHog project | human task · ready | [S-R1-083.md](../human-tasks/S-R1-083.md) |
| S-R1-094 | Create LLM provider key with cap | human task · waiting on S-R1-061 | [S-R1-094.md](../human-tasks/S-R1-094.md) |
| S-R1-095 | Run beta readiness review | human task · waiting on S-R1-085, S-R1-086, S-R1-088 | [S-R1-095.md](../human-tasks/S-R1-095.md) |
| S-R2-008 | Verify desktop PWA install | human task · waiting on S-R2-004 | [S-R2-008.md](../human-tasks/S-R2-008.md) |
| S-R2-024 | Finalise privacy policy and terms | human task · waiting on S-R2-023 | [S-R2-024.md](../human-tasks/S-R2-024.md) |
| S-R2-026 | Rehearse database restore | human task · waiting on S-R2-025 | [S-R2-026.md](../human-tasks/S-R2-026.md) |
| S-R2-028 | Buy domain and move DNS | human task · ready | [S-R2-028.md](../human-tasks/S-R2-028.md) |
| S-R2-030 | Create Resend account and verify domain | human task · waiting on S-R2-028 | [S-R2-030.md](../human-tasks/S-R2-030.md) |
| S-R2-040 | Enrol in Apple Developer Program | human task · ready | [S-R2-040.md](../human-tasks/S-R2-040.md) |
| S-R2-041 | Register Google Play developer account | human task · ready | [S-R2-041.md](../human-tasks/S-R2-041.md) |
| S-R2-042 | Create native OAuth clients | human task · waiting on S-R2-040, S-R2-041 | [S-R2-042.md](../human-tasks/S-R2-042.md) |
| S-R2-050 | Create Firebase project for FCM | human task · waiting on S-R2-040, S-R2-041 | [S-R2-050.md](../human-tasks/S-R2-050.md) |
| S-R2-054 | Ship Android internal test build | human task · waiting on S-R2-041, S-R2-046, S-R2-049 | [S-R2-054.md](../human-tasks/S-R2-054.md) |
| S-R2-055 | Ship iOS TestFlight build | human task · waiting on S-R2-040, S-R2-047, S-R2-049 | [S-R2-055.md](../human-tasks/S-R2-055.md) |
| S-R2-061 | Set up beta programme | human task · waiting on S-R2-058 | [S-R2-061.md](../human-tasks/S-R2-061.md) |
| S-R2-062 | Run release readiness review | human task · waiting on S-R2-008, S-R2-014, S-R2-027 | [S-R2-062.md](../human-tasks/S-R2-062.md) |
| S-R2-064 | Decide how to source and show other companies' logos | human task · ready | [S-R2-064.md](../human-tasks/S-R2-064.md) |
| S-R3-003 | Complete store privacy declarations | human task · waiting on S-R2-024 | [S-R3-003.md](../human-tasks/S-R3-003.md) |
| S-R3-005 | Run Play closed test | human task · waiting on S-R2-054 | [S-R3-005.md](../human-tasks/S-R3-005.md) |
| S-R3-006 | Submit iOS app for review | human task · waiting on S-R2-055, S-R3-001, S-R3-002 | [S-R3-006.md](../human-tasks/S-R3-006.md) |
| S-R3-007 | Release Android to production | human task · waiting on S-R3-001, S-R3-002, S-R3-003 | [S-R3-007.md](../human-tasks/S-R3-007.md) |
| S-R3-010 | Author five seed city guides | human task · waiting on S-R3-009 | [S-R3-010.md](../human-tasks/S-R3-010.md) |
| S-R3-015 | Build metrics dashboards | human task · waiting on S-R1-085 | [S-R3-015.md](../human-tasks/S-R3-015.md) |
| S-R3-016 | Execute launch sequence | human task · waiting on S-R3-006, S-R3-007, S-R3-010 | [S-R3-016.md](../human-tasks/S-R3-016.md) |
| S-R3-019 | Run first onboarding experiment | human task · waiting on S-R3-018 | [S-R3-019.md](../human-tasks/S-R3-019.md) |
| S-R3-023 | Run model bake-off with evals | human task · waiting on S-R3-022, S-R3-024 | [S-R3-023.md](../human-tasks/S-R3-023.md) |
| S-R3-027 | Rehearse Postgres migration | human task · waiting on S-R3-026 | [S-R3-027.md](../human-tasks/S-R3-027.md) |
| S-R3-029 | Rehearse rung 1 upgrade | human task · waiting on S-R3-028 | [S-R3-029.md](../human-tasks/S-R3-029.md) |
| S-R3-039 | Review launch metrics and decide | human task · waiting on S-R3-016 | [S-R3-039.md](../human-tasks/S-R3-039.md) |
| S-R3-040 | Hold beta kill-or-continue review | human task · waiting on S-R2-062 | [S-R3-040.md](../human-tasks/S-R3-040.md) |
| chore-choose-email-provider | Choose an email provider so Landed can send people their plan | human task · ready | [chore-choose-email-provider.md](../human-tasks/chore-choose-email-provider.md) |
| chore-city-guide-groups | Add a contact route for city guide group submissions, and vet any chat groups | human task · ready | [chore-city-guide-groups.md](../human-tasks/chore-city-guide-groups.md) |
| chore-delete-old-preview-resources | Remove the leftover GitHub preview environment and PRODUCTION_URL variable | human task · ready | [chore-delete-old-preview-resources.md](../human-tasks/chore-delete-old-preview-resources.md) |
| chore-google-oauth-redirect-uris | Fix the Google OAuth redirect URIs for the new workers.dev address | human task · done | [chore-google-oauth-redirect-uris.md](../human-tasks/chore-google-oauth-redirect-uris.md) |
| chore-protect-main-branch | Protect the main branch on GitHub | human task · ready | [chore-protect-main-branch.md](../human-tasks/chore-protect-main-branch.md) |
| chore-roll-cloudflare-token | Put the rolled Cloudflare token into GitHub and prove a deploy | human task · ready | [chore-roll-cloudflare-token.md](../human-tasks/chore-roll-cloudflare-token.md) |
| chore-set-sentry-dsn | Set SENTRY_DSN on the Worker and send the two test errors | human task · ready | [chore-set-sentry-dsn.md](../human-tasks/chore-set-sentry-dsn.md) |
