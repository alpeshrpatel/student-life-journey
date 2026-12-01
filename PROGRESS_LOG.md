# Progress Log — Student Life Journey

> **Single entry point** for developers and agents. Read this first; it points to the detailed
> planning log and board rather than duplicating them. It doubles as the TODO list.

**Last updated:** 2026-12-01 · **Branch:** `feat/landing-motion` · **Phase:** R0 code complete; one live app (`slj-production`, ADR-0028); landing page live (ADR-0029)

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
- Stories on disk: 236 of 253 (R0 47, R1 95, R2 62, R3 32 of 40, R4 0 of 9); 30 ADRs written
- Last story written: S-R3-032; next to write: **S-R3-033**
- Execution: R0 43 of 47 finished (see `tracker.py summary` for `DONE` vs `DONE*`); 3 `BLOCKED` (S-R0-043, 044, 047) and 1 waiting on you (S-R0-045). Per-story detail in `EXECUTION_LOG.md`
- Landing page: S-R2-056 (`f8dbf7ae7a`) and S-R2-057 (`acbfb0d9ca`) `DONE*`, built early at the founder's request; the opening animation is separate work ([`apps/site/ANIMATION.md`](apps/site/ANIMATION.md))

## Next / TODO
- [ ] Opening animation (second web agent): follow [`apps/site/ANIMATION.md`](apps/site/ANIMATION.md); change only `apps/site/src/components/animation/`
- [x] Publish the landing page: `DEPLOY_SITE` is `true`, live at <https://slj-site.amargajananmohite200.workers.dev>; headers and 404 checked on 2026-12-01 (S-R2-056 AC2)
- [ ] Once the site is live, send signed-out visitors on the app's `/` to it (new story; today `/` still shows sign-in)
- [ ] Landing page follow-ups: when Plan or Housing ships, set `features.plan` / `features.housing` in `apps/site/src/content/landing.ts` and check the wording; add Privacy and Terms links after S-R1-082; check motion in Safari
- [ ] Delete the old `slj-preview` Worker and D1 database, its Google callback URL, and the `preview` GitHub environment and `PRODUCTION_URL` variable (ADR-0028)
- [ ] Set `SENTRY_DSN` on the Worker, then send the two test errors (S-R0-040; the API trigger `health?boom=1` only fires in `preview`, so it needs a follow-up)
- [ ] Sign in on the app with Google; then S-R0-045 (R0 release check)
- [ ] S-R0-043 Worker CPU trial: needs your sign-in on the app; its temporary routes now go to the live app
- [ ] S-R0-044 mobile sign-in trial: needs Xcode, Android Studio, two OAuth clients
- [ ] S-R0-047 web push trial: needs VAPID keys on the app and a browser permission
- [ ] Web bundle is 231.84 kB gzip, over the 200 kB R1 limit
- [ ] Write remaining stories S-R3-033..040 and S-R4-001..009, then `tracker.py sync`
- [ ] Generate `12_BACKLOG_INDEX.md`, run the review checklist, write `99_FINAL_REPORT.md`
- [ ] Review the key ADRs (platform, data/DB, ORM, auth, stack-fit gate ADR-0000)
- [ ] Roll the Cloudflare API token that was pasted in chat; keep the new one only as the GitHub secret `CLOUDFLARE_API_TOKEN`
- [ ] GitHub: protect `main` (require the `verify` check) and put your username in `.github/CODEOWNERS` (S-R0-031 follow-up)
- [ ] Review the wording of `apps/web/src/i18n/locales/en/errors.json` (written by the executor)

## Blocked / needs owner (from the board, re-check before acting)
- Push the local branch to GitHub (earlier session had no GitHub access, HTTP 403)
- Decide execution mode (`PLAN_ONLY` vs `PLAN_THEN_BOOTSTRAP`) and which MVP doc is the plan of record
- Delete or relocate `docs/TechnicalArchitecture.docx` (describes a different product)

## Changelog (newest first)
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
