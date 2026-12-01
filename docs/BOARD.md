# Project Board — Student Life Relocation Agent

> **One glance, no file-hopping.** Update this file whenever work moves. Newest changes go at the top of each column.
> Legend: ✅ done · 🔄 in progress · ⏭️ next · 🧊 later · ⛔ blocked · ❓ decision needed

**Last updated:** 2026-12-01 · **Current phase:** R0 — Walking skeleton (executing; accounts ready, deploy next) · **R0 progress:** see `tracker.py summary` (human chores S-R0-011, S-R0-036, S-R0-039 done; S-R0-037 `DONE*`)

Story-level status lives in the tracker (`python3 docs/plan/tools/tracker.py summary`, `docs/plan/00_PROGRESS_LOG.md` §5). Per-story detail and the human actions queue live in `docs/plan/EXECUTION_LOG.md`. This board stays high level.

---

## ⛔ Blocked (fix these first)

Nothing is blocked on accounts any more: Google OAuth client, Cloudflare account with two D1 databases, and both Sentry projects exist (2026-12-01). Remaining human steps are listed under Next.

## ❓ Decisions needed from you

| Decision | Options | Recommendation |
|---|---|---|
| Merge PR #2 now or after auth lands | Merge now (CI `verify` green, mergeable) / keep R0 on one long branch | Merge now: smaller PRs, and `main` stops pointing at the archived Next.js prototype |
| Code owner for `.github/CODEOWNERS` (S-R0-031 step 3) | `@amarmohite2001` / `@alpeshrpatel` / both | Your call; the file still says `@FOUNDER_GITHUB_HANDLE` |
| Branch protection for `main` (S-R0-031 step 3) | Require PR + `verify` check / also require an approving review | Require PR + `verify`, block force-push and deletion; add required reviews only once a second person reviews regularly. Needs a repo admin |

---

## 🔄 In progress

| ID | Item | Notes |
|---|---|---|
| S-R2-057 | Landing page opening animation (second web agent) | Brief: `apps/site/ANIMATION.md`. The page is live at https://slj-site.amargajananmohite200.workers.dev with an empty panel until this lands |
| R0 | Walking skeleton on branch `exec/batch-01-r0` ([PR #2](https://github.com/alpeshrpatel/student-life-journey/pull/2)), batch 02 in [PR #4](https://github.com/alpeshrpatel/student-life-journey/pull/4) | pnpm monorepo, Hono API on Cloudflare Workers + D1/Drizzle, Better Auth (email/password in dev, Google once S-R0-011 is done), onboarding and dashboard API, app shell, README. Still unblocked: S-R0-023 sign-in screen, S-R0-030 dashboard hero, S-R0-034 Playwright smoke |
| Planning | Remaining stories and reports | 236 of 253 story files written. Missing: S-R3-033..040, S-R4-001..009, `12_BACKLOG_INDEX.md`, `99_FINAL_REPORT.md` |

## ⏭️ Next (in order)

| # | Item | Output | Depends on |
|---|---|---|---|
| 1 | Do the three human chores (S-R0-011, S-R0-036, S-R0-039), then tick them in `EXECUTION_LOG.md` and run `tracker.py set <id> DONE` | Accounts and credentials ready | Nothing, can start now |
| 2 | Retarget and merge PR #2; protect `main` and set the code owner | R0 work on `main`, merges gated by `verify` | Decisions above |
| 3 | Run the next executor batch (`/run-stories`): S-R0-023 sign-in screen, S-R0-030 dashboard hero, S-R0-034 Playwright smoke | Signed-in walking skeleton, end to end in tests | Nothing (Google sign-in itself needs S-R0-011) |
| 4 | Environments and deploy: S-R0-037 → S-R0-038, then Sentry, runbooks, spikes | Deployed skeleton on free tier | #1 (S-R0-036, S-R0-039) |
| 5 | Write the 17 missing stories, then `tracker.py sync`, backlog index and final report | Complete plan | Nothing (can run in parallel) |

## 🧊 Later

| Release | Theme | Status |
|---|---|---|
| R0 | Walking skeleton: auth + one end-to-end slice, deployed, CI | 🔄 33 of 47 done (with PR #4) |
| R1 | Core promise: AI plan, tasks, housing math, places, concierge | Stories written (95), not started |
| R2 | Installable and trustworthy: PWA/mobile/desktop shells, offline, privacy | Stories written (62), not started |
| R3 | Launch and learn: stores, go-to-market, referrals, scaling rehearsal | 32 of 40 stories written, not started |
| R4+ | Deferred agents (connectivity, transport, food, safety, health…) | Parked; 9 stories not yet written |

## ✅ Done

| Date | What | Where |
|---|---|---|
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

---

## 📌 Snapshot of the repo (verified 2026-11-30, on `exec/batch-01-r0`)

| Area | State |
|---|---|
| Layout | pnpm workspace: `apps/api`, `apps/web`, `packages/*`; old Next.js prototype in `legacy/prototype/` |
| Stack | Hono on Cloudflare Workers, D1 + Drizzle, Better Auth (schema only so far), Vite + React web app, TypeScript, Zod |
| Tooling | ESLint, Prettier, dependency-cruiser, Husky + commitlint (subjects end with `(S-Rn-NNN)` or `(no-story)`), Node 24 via mise |
| CI | `.github/workflows/ci.yml` job `verify` on every PR and on pushes to `main` |
| Missing | Google sign-in credentials, sign-in screen, deploy pipeline, Sentry, runbooks, `main` branch protection, a real CODEOWNERS handle |
| Note | `main` itself still holds the prototype layout until PR #2 merges |

## How this board stays honest

- **Executors (stories):** set status with `tracker.py`, append to `EXECUTION_LOG.md`, and touch this board when a release count, blocker or decision changes.
- **You:** move items under "Decisions needed" and "Blocked", and mark human chores done.
- Story-level detail belongs in the tracker and the execution log, not here.
