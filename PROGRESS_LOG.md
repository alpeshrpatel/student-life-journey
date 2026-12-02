# Progress Log — Student Life Journey

> **Single entry point** for developers and agents. Read this first; it points to the detailed
> planning log and board rather than duplicating them. It doubles as the TODO list.

**Last updated:** 2026-12-01 · **Phase:** moving to R1. R0 is built and deployed; its open checks are deferred (see "R0 deferred"). Live: `slj-production` (ADR-0028) and the landing page (ADR-0029)

## Where the detail lives
| What | File |
| --- | --- |
| Board (blocked, decisions, in progress, next) | [`docs/BOARD.md`](docs/BOARD.md) |
| Planning progress log, resume checkpoint, story tracker | [`docs/plan/00_PROGRESS_LOG.md`](docs/plan/00_PROGRESS_LOG.md) (Section 0 = resume point, Section 5 = tracker) |
| What the executor agent did, human actions queue | [`docs/plan/EXECUTION_LOG.md`](docs/plan/EXECUTION_LOG.md) |
| Executor instructions / run command | [`docs/plan/EXECUTOR_PROMPT.md`](docs/plan/EXECUTOR_PROMPT.md), `.claude/commands/run-stories.md` |

## How to update this file
1. Keep this a short summary. Put per-story detail in `EXECUTION_LOG.md` and status in the tracker (`python3 docs/plan/tools/tracker.py`).
2. Update "Next / TODO" and the Changelog whenever the board changes; keep `docs/BOARD.md` consistent.

## Status
- Stories on disk: 246 of 263 (R0 47, R1 95, R2 72, R3 32 of 40, R4 0 of 9); 31 ADRs (ADR-0000 to ADR-0030)
- R0: 43 of 47 finished (40 `DONE`, 3 `DONE*`); 3 `BLOCKED` (S-R0-043, 044, 047) and 1 `WAITING HUMAN` (S-R0-045). The R0 exit criteria (`10_RELEASE_PLAN.md`) are therefore not all met
- R1: 29 of 95 finished. Batch 07 ([PR #19](https://github.com/alpeshrpatel/student-life-journey/pull/19), merged): the Housing & cost check screen (S-R1-001 to 004, 025, 065, 066, 068, 069, 075, 076 `DONE*`). Batch 08 ([PR #20](https://github.com/alpeshrpatel/student-life-journey/pull/20), merged): the plan and tasks engine, the ranked Dashboard and the Tasks screen (S-R1-005 to 014, 016 to 020, 067, 072, 073). 18 stories cannot start until S-R0-043 is `DONE`
- R2: 2 of 62 finished: landing page S-R2-056 (`f8dbf7ae7a`) and S-R2-057 (`acbfb0d9ca`), both `DONE*`, built early at the founder's request
- Production health answered 200 on 2026-12-01 (version `90d5198`)
- Per-story detail: `EXECUTION_LOG.md`; counts: `python3 docs/plan/tools/tracker.py summary`

## Next / TODO

### R1 (current)
- [x] Merge [PR #20](https://github.com/alpeshrpatel/student-life-journey/pull/20) (batch 08). The deploy of `4c6849f` succeeded on 2026-12-01, which applies migrations 0002 to 0004 to `slj-prod`; open the live app once to confirm the dashboard and Tasks screen work with your account
- [ ] Read the task titles and reasons in `packages/domain/src/i18n/en.ts` (S-R1-008 asks for a human read)
- [ ] Delete the merged branches `exec/batch-08-r1` and `fix/gitleaks-template-keys` on GitHub
- [ ] Resources page, next steps: stories S-R2-063 to S-R2-072 make it look finished and interactive (first-party scripts rule, logo sourcing decision S-R2-064 `HUMAN`, logo tiles, redesign, search and filter, saved shortlist, needs picker, motion, weekly link check, quality gate). Order: 063 and 064 first (064 needs your decision), then 065, 066, then 067 to 070 in any order, 071 any time, 072 last. Still without a story: user ratings and comments (API, D1 table, sign-in to post, moderation)
- [ ] Decide whether housing tasks due after arrival should outrank pre-arrival tasks while housing is SEARCHING (`HousingBlockerSpec` adds +25 to every HOUSING task)
- [ ] S-R1-015 (outbox cron drain) is still TODO; today the outbox drains after each response only
- [ ] Decide where Housing lives in the mobile bottom tabs (today only reachable from the desktop sidebar or by URL)
- [ ] S-R1-076 follow-up: wire the second request for the explanation once S-R1-060 lands
- [ ] Before S-R1-058: finish S-R0-043. The R1 entry criteria also ask for a recorded choice between streamed and non-streamed replies. It holds back S-R1-058 to 061, 074, 076 to 078, 080, 085 to 091, 094 and 095
- [ ] Human chores that can start now: S-R1-026 (Geoapify API key) and S-R1-083 (PostHog project)
- [ ] Web bundle is about 246 kB gzip (measured 2026-12-01 on batch 08), over the 200 kB R1 limit

### R0 deferred (founder will do these later; decided 2026-12-01)
- [ ] Google OAuth client: add redirect URI `https://slj-production.landed.workers.dev/api/auth/callback/google` and origin `https://slj-production.landed.workers.dev` (subdomain changed 2026-12-01); remove the old `amargajananmohite200` entries
- [ ] Sign in on the app with Google; then S-R0-045 (R0 release check)
- [ ] S-R0-043 Worker CPU trial: needs your sign-in on the app; its temporary routes go to the live app
- [ ] S-R0-044 mobile sign-in trial: needs Xcode, Android Studio, two OAuth clients (needed before S-R2-043)
- [ ] S-R0-047 web push trial: needs VAPID keys on the app and a browser permission (needed before S-R2-038)
- [ ] Set `SENTRY_DSN` on the Worker, then send the two test errors (S-R0-040; the API trigger `health?boom=1` only fires in `preview`, so it needs a follow-up)

### Landing page
- [ ] Opening animation: [PR #14](https://github.com/alpeshrpatel/student-life-journey/pull/14) is open. Decide on its colours, 6 s length and new wording, then update [`apps/site/ANIMATION.md`](apps/site/ANIMATION.md)
- [x] Publish the landing page: `DEPLOY_SITE` is `true`, live at <https://slj-site.landed.workers.dev>; headers and 404 checked on 2026-12-01 (S-R2-056 AC2)
- [ ] Send signed-out visitors on the app's `/` to the landing page (new story; today `/` still shows sign-in)
- [ ] Follow-ups: when Plan or Housing ships, set `features.plan` / `features.housing` in `apps/site/src/content/landing.ts` and check the wording; add Privacy and Terms links after S-R1-082; check motion in Safari

### Security and housekeeping
- [ ] Roll the Cloudflare API token that was pasted in chat; keep the new one only as the GitHub secret `CLOUDFLARE_API_TOKEN`
- [ ] GitHub: protect `main` (require the `verify` check) (S-R0-031 follow-up; `CODEOWNERS` has no owner by decision)
- [ ] Delete the old `slj-preview` Worker and D1 database, its Google callback URL, and the `preview` GitHub environment and `PRODUCTION_URL` variable (ADR-0028)
- [ ] Review the key ADRs (platform, data/DB, ORM, auth, stack-fit gate ADR-0000)
- [ ] Review the wording of `apps/web/src/i18n/locales/en/errors.json` (written by the executor)

### Planning
- [ ] Write remaining stories S-R3-033..040 and S-R4-001..009, then `tracker.py sync`
- [ ] Generate `12_BACKLOG_INDEX.md`, run the review checklist, write `99_FINAL_REPORT.md`

## Changelog (newest first)
- 2026-12-01 — Ten stories written for the Resources page (S-R2-063 to S-R2-072): logos, redesign, search, shortlist, picker, motion, link check, quality gate; ADR-0031 and ADR-0032 are named in them and not yet written
- 2026-12-01 — PR #23 merged: `.gitleaks.toml` allows the baseline plan template keys (gitleaks 8.24 read them as API keys). PR #21 (the same S-R1-005 to 010 built separately) merged before #20; #20 kept its implementation when `main` was merged in. PR #20 merged; the deploy succeeded
- 2026-12-01 — Public Resources page on the landing site (branch `feat/resources-hub`, no story): `/resources` lists 55 sites in 10 groups (renting, walkthroughs and safety, maps, things to do, communities, flights, getting around, money and phone, furnishing, jobs) with jump links; no sign-in; header and footer links; the app is unchanged. Site tests now allow outbound links on that page only
- 2026-12-01 — R1 batch 08 (PR #20): task and plan tables, transactional outbox, idempotency keys, onboarding writes the baseline plan, `/api/v1/tasks` and `/api/v1/plan`, ranked dashboard, the Tasks screen and the real Dashboard; PR #19 merged
- 2026-12-01 — Cloudflare `workers.dev` subdomain changed to `landed`: `APP_BASE_URL`, the landing page's app link and site URL, tests and docs now use `*.landed.workers.dev` (old addresses no longer resolve); the founder adds the new Google OAuth redirect URI
- 2026-12-01 — R1 batch 07 (PR #19): money value object, housing cost and verdict rules, `POST /api/v1/housing/evaluate`, shared web states (toast, banner, state blocks, query keys) and the `/housing` screen
- 2026-12-01 — Docs brought up to date; founder deferred the open R0 stories (S-R0-043, 044, 045, 047) and moved on to R1
- 2026-12-01 — PR #16 merged: preview links on every pull request (ADR-0030)
- 2026-12-01 — PR #15 merged: all six landing page scenes with scroll motion
- 2026-12-01 — Landing page published (`DEPLOY_SITE` set to `true`); live security headers and 404 page checked
- 2026-12-01 — Landing page shows all six scenes, with CSS scroll motion, a header that stays on screen and checks from 320 px; journey and real cost labelled "Coming soon"; a second pass added more scroll motion
- 2026-12-01 — Landing page built in `apps/site` as its own Worker (ADR-0029), "Tide Day" design: S-R2-056 (`f8dbf7ae7a`) and S-R2-057 (`acbfb0d9ca`) `DONE*`; animation space reserved; deploy job off until `DEPLOY_SITE` is `true`; README and reference docs updated; `frontend-design` skill added
- 2026-12-01 — One deployed environment (ADR-0028): `preview` removed from `wrangler.jsonc`, the deploy workflow, docs and runbook; `main` deploys to `slj-production`; manual deploys are `main` only; `PRODUCTION_URL` no longer used
- 2026-12-01 — Batch 06: Workers Logs enabled; Playwright smoke test (S-R0-034), Sentry (S-R0-040), deploy and rollback runbook (S-R0-042); preview and production live; S-R0-037, 041 now `DONE`; S-R0-043, 044, 047 `BLOCKED`, 045 waiting on owner
- 2026-12-01 — Batch 05: S-R0-038 deploy workflow `DONE*` (`8f975f7959`, not yet run on GitHub); preview deployed by hand with both database migrations; API unhealthy until the Worker secrets are set
- 2026-12-01 — Batch 04: S-R0-023 sign-in screen `DONE` (`55742ee05a`; standard Google button `f42e23f074`; real Google sign-in confirmed) and S-R0-030 dashboard hero `DONE` (`634c1fcab5`); S-R0-037 tracker row completed (`630f7aa277`, PR #8)
- 2026-12-01 — Human chores S-R0-011, S-R0-036, S-R0-039 done (Google OAuth client, Cloudflare + two D1 databases, Sentry projects); S-R0-037 `DONE*` (preview and production environments configured and dry-run verified; live deploy checks wait for S-R0-038); PRs #2 and #4 (via #7) merged to `main`; CODEOWNERS intentionally has no owner
- 2026-11-30 — S-R0-046 done: superseded banners on both legacy specs (`b08192c3f8`); `docs/BOARD.md` refreshed to R0 reality
- 2026-11-20 — S-R0-033 done: commit hooks (husky, lint-staged) and commitlint with story-ID rule (`8ca1e1d674`)
- 2026-11-20 — S-R0-032 done: dependency boundary checks (`pnpm depcruise`) in CI (`d37cd66db5`)
- 2026-11-20 — S-R0-031 done: CI workflow (`verify` job), PR template, CODEOWNERS placeholder (`dbc97ceb18`)
- 2026-11-20 — S-R0-026 done: `computeFirstPriority` rule table in the domain package (`2158cf0b72`)
- 2026-11-20 — S-R0-024 done: `relocation_profile` table, migration and repository (`318bc24327`)
- 2026-11-20 — S-R0-021 partly done, BLOCKED for `me()`: `@slj/api-client` with `health()` and `config()`; `me()` still to add after S-R0-014 (`c72763466e`)
- 2026-11-20 — S-R0-020 done: i18n scaffolding (English), locale-aware formatters (`e68c439b6d`)
- 2026-11-20 — S-R0-019 done: Field and Input primitives with accessible labels, hints and errors (`abc7775bd3`)
- 2026-11-20 — S-R0-018 done: Button and Tag primitives with `cn` helper (`93ce326ec1`)
- 2026-11-20 — S-R0-017 done: Tide design tokens, self-hosted Archivo font, hex-colour lint rule (`131b4eac71`)
- 2026-11-20 — S-R0-016 done: `@slj/web` Vite/React/Router scaffold served by the Worker as an SPA (`6444d9ff1f`)
- 2026-11-20 — S-R0-012 done: Better Auth schema migration (`0000_auth.sql`), FK cascade and unique constraints tested (`3bcd997dab`)
- 2026-11-20 — S-R0-010 done: D1 binding, Drizzle client, counting wrapper, composition root, `x-db-calls` header, migration test setup (`7bf7320a06`)
- 2026-11-20 — S-R0-009 done: structured request logging with field deny-list (`1519f77ad4`)
- 2026-11-20 — S-R0-008 done: error envelope, typed `AppError` classes, request IDs, Zod validation hook (`d5791fe532`)
- 2026-11-20 — S-R0-007 done: configuration module (`parseEnv`, `parseFlags`), `GET /api/v1/config`, `.dev.vars.example` (`262da8479b`)
- 2026-11-20 — PR #2 opened for batch 01 (S-R0-001..006)
- 2026-11-20 — S-R0-006 done: `@slj/api` Hono Worker with `GET /api/v1/health`, tests run in workerd (`b6461e98c6`); pnpm `allowBuilds` for esbuild/workerd
- 2026-11-20 — S-R0-005 done: `@slj/contracts` package (error codes, error envelope, money, health), 7 tests (`f13f9afde0`)
- 2026-11-20 — S-R0-004 done: `@slj/domain` package with date math and Zod date/time schemas, 18 tests (`3371d9acdb`)
- 2026-11-20 — S-R0-003 done: ESLint 9 flat config + Prettier, `pnpm lint` / `format:check` pass (`ab87151cd2`); `docs/` excluded from Prettier
- 2026-11-20 — S-R0-002 done: pnpm workspace root, Node 24 / pnpm 12.18 toolchain pins, `tsconfig.base.json` (`bd5e8e5974`); needed `engineStrict: true` in `pnpm-workspace.yaml` (pnpm 12). Local default Node is 22, so use `mise`
- 2026-11-20 — S-R0-001 done: prototype moved to `legacy/prototype/`, `.gitignore` and `legacy/README.md` added (`1eadc09ea9`); human stories S-R0-011, S-R0-036, S-R0-039 queued
- 2026-11-15 — Executor prompt, execution log, tracker tool and `run-stories` command added (`9654eab`)
- 2026-11-14/15 — Architecture finalized, stories created, scaling ladder defined (`5fc9bee`)
