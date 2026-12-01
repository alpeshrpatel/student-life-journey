# Project Board — Student Life Relocation Agent

> **One glance, no file-hopping.** Update this file whenever work moves. Newest changes go at the top of each column.
> Legend: ✅ done · 🔄 in progress · ⏭️ next · 🧊 later · ⛔ blocked · ❓ decision needed

**Last updated:** 2026-12-01 · **Current phase:** R1 — Core promise (ready to start) · **R0:** built and deployed, 43 of 47 finished, open checks deferred

Story-level status lives in the tracker (`python3 docs/plan/tools/tracker.py summary`, `docs/plan/00_PROGRESS_LOG.md` §5). Per-story detail and the human actions queue live in `docs/plan/EXECUTION_LOG.md`. This board stays high level.

---

## ⛔ Blocked

| Item | Needs | Holds back |
|---|---|---|
| S-R0-043 Worker CPU trial | Your Google sign-in on the live app | S-R1-058 and 17 stories that depend on it (concierge, AI plan and housing text, parts of the screens, analytics, end-to-end tests, R1 release review) |
| S-R0-044 mobile sign-in trial | Xcode, Android Studio, two OAuth clients | S-R2-043 and the mobile shell stories |
| S-R0-047 web push trial | VAPID keys on the app, a browser permission | S-R2-038 and the push stories |
| S-R0-045 R0 release check | Google sign-in on the live app, Sentry test errors | The R0 gate only |

## ❓ Decisions needed from you

| Decision | Options | Recommendation |
|---|---|---|
| S-R1-058 concierge replies | Streamed on Workers Free / Workers Paid ($5 a month) / non-streamed | Run S-R0-043 first; it measures whether streaming fits the free plan |
| Branch protection for `main` | Require PR + `verify` check / also require an approving review | Require PR + `verify`, block force-push and deletion. Needs a repo admin |
| Opening animation ([PR #14](https://github.com/alpeshrpatel/student-life-journey/pull/14)) | Accept its colours, 6 s length and wording / keep `ANIMATION.md` | Check the wording against the claims rules (`11_GO_TO_MARKET.md` §3 and §13) before merging |

---

## 🔄 In progress

| ID | Item | Notes |
|---|---|---|
| S-R2-057 | Landing page opening animation | [PR #14](https://github.com/alpeshrpatel/student-life-journey/pull/14) open. The page is live at https://slj-site.amargajananmohite200.workers.dev |
| Planning | Remaining stories and reports | 236 of 253 story files written. Missing: S-R3-033..040, S-R4-001..009, `12_BACKLOG_INDEX.md`, `99_FINAL_REPORT.md` |

## ⏭️ Next (in order)

| # | Item | Output | Depends on |
|---|---|---|---|
| 1 | Run the first R1 batch (`/run-stories R1`), starting at S-R1-001 | Money, housing and plan foundations | This documentation update merged |
| 2 | Human chores S-R1-026 (Geoapify key) and S-R1-083 (PostHog project) | Places and analytics unblocked | Nothing |
| 3 | Finish S-R0-043 and record the S-R1-058 choice here | Concierge and AI stories unblocked | Google sign-in on the live app |
| 4 | Close the rest of R0 (S-R0-044, 045, 047) | R0 exit criteria met | Your time and tools |

## 🧊 Later

| Release | Theme | Status |
|---|---|---|
| R0 | Walking skeleton: auth + one end-to-end slice, deployed, CI | 43 of 47 finished; 4 deferred |
| R1 | Core promise: AI plan, tasks, housing math, places, concierge | ⏭️ 0 of 95 started |
| R2 | Installable and trustworthy: PWA/mobile/desktop shells, offline, privacy | 2 of 62 (landing page, built early) |
| R3 | Launch and learn: stores, go-to-market, referrals, scaling rehearsal | 32 of 40 stories written, not started |
| R4+ | Deferred agents (connectivity, transport, food, safety, health…) | Parked; 9 stories not yet written |

## ✅ Done

| Date | What | Where |
|---|---|---|
| 2026-12-01 | Preview links on every pull request ([ADR-0030](plan/adr/ADR-0030-pull-request-previews.md)) | [PR #16](https://github.com/alpeshrpatel/student-life-journey/pull/16) |
| 2026-12-01 | R0 batches 04 to 06: sign-in and dashboard screens, deploy workflow, Sentry, smoke test, runbook; app deployed | [PR #9](https://github.com/alpeshrpatel/student-life-journey/pull/9), [#10](https://github.com/alpeshrpatel/student-life-journey/pull/10), [#11](https://github.com/alpeshrpatel/student-life-journey/pull/11) |
| 2026-12-01 | Landing page: all six scenes, CSS scroll motion, "Coming soon" on unbuilt features | [PR #15](https://github.com/alpeshrpatel/student-life-journey/pull/15) |
| 2026-12-01 | Landing page built as its own Worker, `slj-site` ([ADR-0029](plan/adr/ADR-0029-landing-page-worker.md)): S-R2-056 and S-R2-057 `DONE*` | [PR #13](https://github.com/alpeshrpatel/student-life-journey/pull/13) |
| 2026-12-01 | One deployed environment: `preview` removed, `main` deploys to `slj-production` ([ADR-0028](plan/adr/ADR-0028-single-deployed-environment.md)); old preview Worker and database to delete by hand | this PR |
| 2026-12-01 | Accounts ready: Google OAuth client, Cloudflare + D1 (`slj-preview`, `slj-prod`), Sentry projects (`slj-api`, `slj-web`). PRs #2, #4 (via #7) merged to `main`; preview and production Worker environments configured (S-R0-037); CODEOWNERS left without an owner by decision | [PR #7](https://github.com/alpeshrpatel/student-life-journey/pull/7) |
| 2026-11-30 | R0 batch 02: auth code (S-R0-013–015), API client `me()`, session provider, onboarding + dashboard endpoints, app shell, onboarding wizard, security headers, README (S-R0-041, `DONE*`) | [PR #4](https://github.com/alpeshrpatel/student-life-journey/pull/4) |
| 2026-11-30 | Board refreshed to match the repo; legacy specs marked superseded (S-R0-046) | this file; `docs/student_life_relocation_agent_*.md` |
| 2026-11-20 | R0 batch 01: 21 stories (workspace, toolchain, domain + contracts packages, API Worker, config/flags, error envelope, logging, D1/Drizzle, Better Auth schema, profile repository, first priority, web app, Tide tokens, primitives, i18n, CI `verify`, dependency boundaries, commit hooks). Prototype archived under `legacy/prototype/`; stray `.DS_Store` files removed and ignored (S-R0-001) | [PR #2](https://github.com/alpeshrpatel/student-life-journey/pull/2), `docs/plan/EXECUTION_LOG.md` |
| 2026-11-20 | Planning package merged to `main` (ADRs, docs 01–15, 236 stories, executor prompt, tracker) | [PR #1](https://github.com/alpeshrpatel/student-life-journey/pull/1) |
| 2026-11-15 | Executor hand-over built: `EXECUTOR_PROMPT.md`, `EXECUTION_LOG.md`, `tools/tracker.py`, `/run-stories` | `docs/plan/` |
| 2026-11-14 | 28 ADRs written | `docs/plan/adr/` |
| 2026-11-14 | Master planning prompt and this board created | `docs/BOARD.md` |

### Resolved decisions (from the 2026-11-14 board)

| Decision | Outcome |
|---|---|
| Fable execution mode | Planning finished first, then execution started story by story (batch 01, 2026-11-20) |
| Stray Teacher-Hub `docs/TechnicalArchitecture.docx` | No longer in the repo |
| Which MVP doc is the plan of record | Focused MVP for product intent; long MVP is the vision doc. Both carry banners (S-R0-046) |
| GitHub access for Claude | Connected; PRs #1 and #2 opened |
| Preview and production, or one app | One app (`slj-production`) until real traffic justifies a second environment (ADR-0028, 2026-12-01) |
| Code owner for `.github/CODEOWNERS` | None assigned (2026-12-01) |
| Finish R0 before R1? | No: S-R0-043, 044, 045 and 047 are deferred and R1 starts now, ahead of the R1 entry criteria in `10_RELEASE_PLAN.md` (founder, 2026-12-01) |

---

## 📌 Snapshot of the repo (verified 2026-12-01, on `main` at `07c526a`)

| Area | State |
|---|---|
| Layout | pnpm workspace: `apps/api`, `apps/web`, `apps/site`, `packages/*`; old Next.js prototype in `legacy/prototype/` |
| Stack | Hono on Cloudflare Workers, D1 + Drizzle, Better Auth with Google, Vite + React web app, Astro landing page, TypeScript, Zod |
| Tooling | ESLint, Prettier, dependency-cruiser, Husky + commitlint (subjects end with `(S-Rn-NNN)` or `(no-story)`), Node 24 via mise |
| CI and deploy | `ci.yml` (job `verify`), `deploy.yml` after CI passes on `main`, `preview.yml` on pull requests |
| Missing | `main` branch protection, `SENTRY_DSN` on the Worker |

## How this board stays honest

- **Executors (stories):** set status with `tracker.py`, append to `EXECUTION_LOG.md`, and touch this board when a release count, blocker or decision changes.
- **You:** move items under "Decisions needed" and "Blocked", and mark human chores done.
- Story-level detail belongs in the tracker and the execution log, not here.
