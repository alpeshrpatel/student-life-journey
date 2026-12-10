# Progress Log — Student Life Journey

> **The single source of truth.** Read this first, as a person or as an agent. It replaces the old `docs/BOARD.md`. Anything between `GENERATED` markers is written by `python3 docs/plan/tools/tracker.py render` from the tracker, the ledger and the human-task guides: never edit it by hand. Everything else is yours to edit.

**Active release:** R1 · **Phase:** core promise (plan, tasks, housing math, places, concierge) · **Last rendered:** 2026-12-06

## How the pieces fit
| Question | Where |
| --- | --- |
| What is done, in review, blocked, next? | This file (generated blocks) |
| What did the executor do in each batch? | [`docs/plan/EXECUTION_LOG.md`](docs/plan/EXECUTION_LOG.md), a ledger (story, status, commit, PR) |
| What exactly happened in a story, and why? | The story file, **section 12 "Execution record"** (`docs/plan/stories/**`) |
| What must I do myself, step by step? | [`docs/human-tasks/`](docs/human-tasks/README.md), one guide per task |
| How do I run the executor? | [`docs/plan/EXECUTOR_PROMPT.md`](docs/plan/EXECUTOR_PROMPT.md), command `/run-stories` |
| Story statuses (source for all of this) | Tracker in [`docs/plan/00_PROGRESS_LOG.md`](docs/plan/00_PROGRESS_LOG.md) §5, edited only through `tracker.py` |
| Problems in the plan itself | [`docs/plan/PLAN_ISSUES.md`](docs/plan/PLAN_ISSUES.md) |
| Problems students and movers face (founder, users, observed) | [`docs/CHALLENGES.md`](docs/CHALLENGES.md); each feeds ideas |
| New ideas, before they become stories | [`docs/IDEAS.md`](docs/IDEAS.md); ideas waiting for a usage signal are in [`docs/plan/14_PARKING_LOT.md`](docs/plan/14_PARKING_LOT.md) |

---

## 1. Active release at a glance
<!-- BEGIN GENERATED:status -->
| Release | Stories | Done (merged) | In review | PR pending | In progress | Blocked | Not started | Human tasks open |
|---|---|---|---|---|---|---|---|---|
| R0 | 43 | 40 | 0 | 0 | 0 | 3 | 0 | 1 of 4 |
| R1 **← active** | 91 | 31 | 12 | 34 | 0 | 1 | 13 | 4 of 4 |
| R2 | 58 | 2 | 9 | 20 | 0 | 0 | 27 | 14 of 14 |
| R3 | 27 | 0 | 0 | 0 | 0 | 0 | 27 | 13 of 13 |
| R4 | 9 | 0 | 0 | 0 | 0 | 0 | 9 | 0 of 0 |

**R1: 77 of 95 finished** `████████████████░░░░` (human tasks count as finished once you mark them done).

**Next story for the executor:** S-R1-090 — Add accessibility checks to E2E (tier 2, size S).
<!-- END GENERATED:status -->

### In flight
<!-- BEGIN GENERATED:inflight -->
| PR | Stories | What it carries |
|---|---|---|
| [#30](https://github.com/alpeshrpatel/student-life-journey/pull/30) | S-R2-063, S-R2-065, S-R2-066, S-R2-067, S-R2-068, S-R2-069, S-R2-070, S-R2-071, S-R2-072 | Allow first-party scripts on the Resources page only; Add logo tiles to every site on the Resources page; Redesign the Resources page layout; … |
| [#33](https://github.com/alpeshrpatel/student-life-journey/pull/33) | S-R1-022, S-R1-032, S-R1-082, S-R1-070, S-R1-024, S-R1-078 | Add profile preferences endpoint; Add age attestation and consent fields; Add legal pages and links; … |
| [#34](https://github.com/alpeshrpatel/student-life-journey/pull/34) | S-R1-023, S-R1-033, S-R1-034, S-R1-035, S-R1-038, S-R1-039 | Add usage counters and budgets; Create AI package with core interfaces; Add fake provider for tests; … |

**Committed, PR not opened yet:** S-R1-043 (branch `claude/project-thread-848sv7`), S-R1-044 (branch `claude/project-thread-848sv7`), S-R1-037 (branch `claude/project-thread-848sv7`), S-R1-045 (branch `claude/project-thread-848sv7`), S-R1-046 (branch `claude/project-thread-848sv7`), S-R1-048 (branch `claude/project-thread-848sv7`), S-R1-036 (branch `claude/project-thread-848sv7`), S-R1-040 (branch `claude/project-thread-848sv7`), S-R1-041 (branch `claude/project-thread-848sv7`), S-R1-042 (branch `claude/project-thread-848sv7`), S-R1-049 (branch `claude/project-thread-848sv7`), S-R1-050 (branch `claude/project-thread-848sv7`), S-R1-051 (branch `claude/project-thread-848sv7`), S-R1-052 (branch `claude/project-thread-848sv7`), S-R1-053 (branch `claude/project-thread-848sv7`), S-R1-054 (branch `claude/project-thread-848sv7`), S-R1-055 (branch `claude/project-thread-848sv7`), S-R1-056 (branch `claude/project-thread-848sv7`), S-R1-057 (branch `claude/project-thread-848sv7`), S-R1-062 (branch `claude/project-thread-848sv7`), S-R1-063 (branch `claude/project-thread-848sv7`), S-R1-064 (branch `claude/project-thread-848sv7`), S-R1-027 (branch `claude/project-thread-848sv7`), S-R1-028 (branch `claude/project-thread-848sv7`), S-R1-029 (branch `claude/project-thread-848sv7`), S-R1-030 (branch `claude/project-thread-848sv7`), S-R1-031 (branch `claude/project-thread-848sv7`), S-R1-047 (branch `claude/project-thread-848sv7`), S-R1-071 (branch `claude/project-thread-848sv7`), S-R1-079 (branch `claude/project-thread-848sv7`), S-R1-081 (branch `claude/project-thread-848sv7`), S-R1-092 (branch `claude/project-thread-848sv7`), S-R2-009 (branch `claude/project-thread-848sv7`), S-R2-010 (branch `claude/project-thread-848sv7`), S-R2-011 (branch `claude/project-thread-848sv7`), S-R2-018 (branch `claude/project-thread-848sv7`), S-R2-019 (branch `claude/project-thread-848sv7`), S-R2-020 (branch `claude/project-thread-848sv7`), S-R2-022 (branch `claude/project-thread-848sv7`), S-R2-021 (branch `claude/project-thread-848sv7`), S-R2-059 (branch `claude/project-thread-848sv7`), S-R2-060 (branch `claude/project-thread-848sv7`), S-R2-001 (branch `claude/project-thread-848sv7`), S-R2-002 (branch `claude/project-thread-848sv7`), S-R2-003 (branch `claude/project-thread-848sv7`), S-R2-005 (branch `claude/project-thread-848sv7`), S-R2-006 (branch `claude/project-thread-848sv7`), S-R1-074 (branch `claude/project-thread-848sv7`), S-R2-033 (branch `claude/project-thread-848sv7`), S-R2-034 (branch `claude/project-thread-848sv7`), S-R2-035 (branch `claude/project-thread-848sv7`), S-R2-036 (branch `claude/project-thread-848sv7`), S-R2-007 (branch `claude/project-thread-848sv7`), S-R1-089 (branch `claude/project-thread-848sv7`)
<!-- END GENERATED:inflight -->

### Recent batches
<!-- BEGIN GENERATED:batches -->
| Batch | Release | Branch | PR | State | Stories |
|---|---|---|---|---|---|
| 12 | R1 | `claude/project-thread-848sv7` | [#34](https://github.com/alpeshrpatel/student-life-journey/pull/34) | in review | 61 |
| 11 | R1 | `claude/project-thread-848sv7` | [#33](https://github.com/alpeshrpatel/student-life-journey/pull/33) | in review | 6 |
| 10 | R2 | `feat/resources-experience` | [#30](https://github.com/alpeshrpatel/student-life-journey/pull/30) | in review | 9 |
| 09 | R1 | `exec/batch-09-r1` | [#27](https://github.com/alpeshrpatel/student-life-journey/pull/27) | merged | 2 |
| 08 | R1 | `claude/project-thread-alhquk-plan` | [#20](https://github.com/alpeshrpatel/student-life-journey/pull/20) | merged | 18 |
| 07 | R1 | `claude/project-thread-alhquk` | [#19](https://github.com/alpeshrpatel/student-life-journey/pull/19) | merged | 11 |

Full ledger: [`docs/plan/EXECUTION_LOG.md`](docs/plan/EXECUTION_LOG.md).
<!-- END GENERATED:batches -->

---

## 2. Needs you
Open human tasks, most useful first. Each links to a step-by-step guide. When you finish one, follow the last section of its guide.

<!-- BEGIN GENERATED:human -->
| | Task | Time | What it unlocks | Guide |
|---|---|---|---|---|
| **now** | S-R2-064 — Decide how to source and show other companies' logos | 10 minutes | closing S-R2-064 and S-R2-065 | [guide](docs/human-tasks/S-R2-064.md) |
| **now** | chore-roll-cloudflare-token — Put the rolled Cloudflare token into GitHub and prove a deploy | 10 minutes | the next deploy and pull request previews | [guide](docs/human-tasks/chore-roll-cloudflare-token.md) |
| soon | S-R1-026 — Create Geoapify API key | 15 minutes | S-R1-027 (place search, geocoding, autocomplete) | [guide](docs/human-tasks/S-R1-026.md) |
| soon | S-R1-083 — Create PostHog project | 20 minutes | S-R1-084 (analytics events) and later product decisions | [guide](docs/human-tasks/S-R1-083.md) |
| soon | S-R2-028 — Buy domain and move DNS | 1 to 2 hours | holds back 39 stories downstream | [guide](docs/human-tasks/S-R2-028.md) |
| soon | S-R2-040 — Enrol in Apple Developer Program | 1 to 2 hours | holds back 30 stories downstream | [guide](docs/human-tasks/S-R2-040.md) |
| soon | S-R2-041 — Register Google Play developer account | 1 to 2 hours | holds back 30 stories downstream | [guide](docs/human-tasks/S-R2-041.md) |
| soon | S-R0-045 — Verify production walking skeleton | 30 to 45 minutes | the R0 release gate | [guide](docs/human-tasks/S-R0-045.md) |
| soon | chore-protect-main-branch — Protect the main branch on GitHub | 10 minutes | safe merging (nothing red can reach main) | [guide](docs/human-tasks/chore-protect-main-branch.md) |
| soon | chore-set-sentry-dsn — Set SENTRY_DSN on the Worker and send the two test errors | 20 minutes | S-R0-040 acceptance criteria, S-R0-045 (R0 release check) | [guide](docs/human-tasks/chore-set-sentry-dsn.md) |
| later | chore-choose-email-provider — Choose an email provider so Landed can send people their plan | 30 minutes | "Email me my plan" (the start flow already saves the address) | [guide](docs/human-tasks/chore-choose-email-provider.md) |
| later | chore-city-guide-groups — Add a contact route for city guide group submissions, and vet any chat groups | 20 minutes | the "Group submissions open soon" slot on every city guide | [guide](docs/human-tasks/chore-city-guide-groups.md) |
| later | chore-delete-old-preview-resources — Remove the leftover GitHub preview environment and PRODUCTION_URL variable | 5 minutes | nothing (clean-up; stops confusion and stray cost) | [guide](docs/human-tasks/chore-delete-old-preview-resources.md) |

**Waiting on earlier stories (25):** [S-R1-094](docs/human-tasks/S-R1-094.md), [S-R1-095](docs/human-tasks/S-R1-095.md), [S-R2-008](docs/human-tasks/S-R2-008.md), [S-R2-024](docs/human-tasks/S-R2-024.md), [S-R2-026](docs/human-tasks/S-R2-026.md), [S-R2-030](docs/human-tasks/S-R2-030.md), [S-R2-042](docs/human-tasks/S-R2-042.md), [S-R2-050](docs/human-tasks/S-R2-050.md), [S-R2-054](docs/human-tasks/S-R2-054.md), [S-R2-055](docs/human-tasks/S-R2-055.md), [S-R2-061](docs/human-tasks/S-R2-061.md), [S-R2-062](docs/human-tasks/S-R2-062.md), …. All are listed in [`docs/human-tasks/README.md`](docs/human-tasks/README.md).
<!-- END GENERATED:human -->

### Decisions needed
| Decision | Options | Recommendation |
| --- | --- | --- |
| Streamed or non-streamed concierge replies (S-R1-058; R1 entry criteria want this recorded) | Streamed on Workers Free / Workers Paid ($5 a month) / non-streamed | Run [S-R0-043](docs/human-tasks/S-R0-043.md) first; it measures whether streaming fits the free plan |
| Visa content and phone tabs (PR pending, Dec 9 brief) | Keep: Visa tab with official links only, no eligibility or fee advice; phone tabs Home, Tasks, Housing, Visa + More / change either | Keep: you asked for a Visa tab, so the earlier "no visa content" boundary now means "official links, never advice"; Plan and Places moved into More because five tabs plus Visa would not fit a phone |
| Paid LLM model (S-R1-094) | Yes with a monthly cap / no | Default no: stay on Workers AI plus heuristic |
| Home budget 96 KB (PR 50) | Keep 96 KB for both animations (about 90 KB raw, 27 KB gzipped) / trim back to 80 KB by dropping one of them | Keep 96 KB: you asked for both, and gzipped Home is still small |
| Home hero framework ([ADR-0037](docs/plan/adr/ADR-0037-home-hero-animation.md)) | Keep Preact (13 KB, fits the 80 KB Home budget) / switch to React as the brief said (about 140 KB; Home budget would go to about 230 KB) | Keep Preact: same JSX and hooks, and the swap later is two imports |
| Opening animation ([PR #14](https://github.com/alpeshrpatel/student-life-journey/pull/14)) | Accept its colours, 6 s length and wording / keep `ANIMATION.md` | Check the wording against the claims rules (`11_GO_TO_MARKET.md` §3 and §13) before merging |

---

## 3. Blockers
<!-- BEGIN GENERATED:blockers -->
| Story | Release | Holds back | Why (see the story's record) |
|---|---|---|---|
| [S-R0-043](docs/plan/stories/R0/S-R0-043-measure-worker-cpu-for-streaming.md) — Measure Worker CPU for streaming | past release | 1 directly, 62 downstream | [section 12](docs/plan/stories/R0/S-R0-043-measure-worker-cpu-for-streaming.md#12-execution-record) |
| [S-R0-044](docs/plan/stories/R0/S-R0-044-prove-capacitor-google-sign-in.md) — Prove Capacitor Google sign-in | past release | 1 directly, 34 downstream | [section 12](docs/plan/stories/R0/S-R0-044-prove-capacitor-google-sign-in.md#12-execution-record) |
| [S-R0-047](docs/plan/stories/R0/S-R0-047-prove-web-push-from-worker.md) — Prove Web Push from Worker | past release | 1 directly, 24 downstream | [section 12](docs/plan/stories/R0/S-R0-047-prove-web-push-from-worker.md#12-execution-record) |
| [S-R1-093](docs/plan/stories/R1/S-R1-093-delete-legacy-prototype.md) — Delete legacy prototype | R1 | 1 directly, 45 downstream | [section 12](docs/plan/stories/R1/S-R1-093-delete-legacy-prototype.md#12-execution-record) |
<!-- END GENERATED:blockers -->

**Past-release items deferred by your decision (2026-12-01):** R0's open checks are not forgotten, only later. They are the human tasks [S-R0-043](docs/human-tasks/S-R0-043.md), [S-R0-044](docs/human-tasks/S-R0-044.md), [S-R0-045](docs/human-tasks/S-R0-045.md), [S-R0-047](docs/human-tasks/S-R0-047.md), [Sentry DSN](docs/human-tasks/chore-set-sentry-dsn.md). The R0 exit criteria (`10_RELEASE_PLAN.md`) are therefore not all met, and R1 began ahead of its entry criteria.

---

## 4. Notes for the active release (R1)
- [ ] Open the live app once to confirm the Dashboard and Tasks screen work with your account (batch 08; its deploy of `4c6849f` succeeded and applied migrations 0002 to 0004)
- [ ] Read the task titles and reasons in `packages/domain/src/i18n/en.ts` (S-R1-008 asks for a human read)
- [ ] Delete the merged branches `exec/batch-08-r1` and `fix/gitleaks-template-keys` on GitHub
- [ ] Resources follow-up (needs a story): user ratings and comments per site (API, a D1 table, sign-in to post, moderation; read-only on the public page); search; a city-aware list; check that each link still loads
- [ ] After the next deploy confirm both cron triggers under Workers → slj-production → Settings → Triggers (S-R1-015)
- [ ] S-R1-076 follow-up: wire the second request for the explanation once S-R1-060 lands
- [x] Web bundle: route-level splitting and a lazy Sentry took first-load JS from about 269 kB to about 199 kB gzip (CSS 8 kB), measured 2026-12-05; the S-R1-091 budget script (180 kB JS) is still to be written
- [ ] Review the wording of `apps/web/src/i18n/locales/en/errors.json` (written by the executor)
- [ ] 18 stories cannot start until S-R0-043 is `DONE` (see Blockers)
- [ ] Batch 11 (PR for `claude/project-thread-848sv7`): merging deploys migrations 0005 (`profile`) and 0006 (`housing_option`) automatically; nothing to run by hand
- [ ] Read the privacy notice and terms at `/legal/privacy` and `/legal/terms` and give a contact address (`CONTACT` in `apps/web/src/screens/legal/legal-layout.tsx`); liability and governing law are marked `[FOUNDER/LAWYER REVIEW]` (S-R1-082)
- [ ] First-time onboarding now needs the "I am 16 or older" box; people who onboarded before this change are asked only if they re-run onboarding (S-R1-032)
- [ ] Try Housing: run the numbers, Save option, save a second, open Compare (S-R1-078); screenshots in project files `r1-compare/`
- [ ] Plan now has 10 Before-arrival tasks (ID and papers, health records added) and 8 dated "settle" milestones due 14, 21, 30, 60 and 90 days after arrival (SIM, bank, health cover, first-month review, transit, renters insurance, a group, 90-day look-back). Read the wording in `packages/domain/src/i18n/en.ts` (keys `task.before.docs.*`, `task.settle.*`). Existing plans pick them up when the plan is next rebuilt
- [ ] Housing has a new "Cash you need before day 30" section (`apps/web/src/screens/housing/move-in-money.tsx`, pure maths in `packages/domain/src/housing/move-in-money.ts`). Lines are not saved yet (shortcut: local state only; save them when people ask). Source chips, the official-links card, a DOCUMENTS category and origin-country packs from `research/reloc-to-landed-feature-spec.md` are NOT built: they need a D1 table rebuild (new category) or an origin-country field first. Guest plan (D1) belongs to the guest-mode thread
- [ ] Deep links: `/onboarding?to=Toronto&from=Pune` prefills the route (a known city or country selects its tile, anything else fills "Somewhere else"; plain place names only). The landing site's city tiles still need to link there (landing thread). A saved draft wins over the link
- [ ] Past plans (D16) not built: it needs an `archived_at` column on `plan` (a migration, after PR 38's 0013) plus a Settings list. Build it after PR 38 merges to avoid a migration clash
- [ ] Dashboard has an "Official sites" card (US, CA, UK, DE, AU; matched from the destination text) with a source chip on every link. Links only, no fees or waiting times. 6 links show "not checked yet" because the build sandbox could not open them (US x2, CA x2, AU tax): open each once, then set `checkedAt` in `packages/domain/src/content/official-links.ts`. Also confirm the emergency numbers (911, 999, 112, 000). The chip turns amber after 180 days
- [ ] Past plans (Settings, Past plans): changing the destination keeps the old plan read-only (up to 5). Migration 0014 (`past_plan`) applies on merge. Plans archived before this change do not exist
- [ ] PR previews (`pr-<n>-slj-production.landed.workers.dev`) now pass the auth and CSRF origin checks, so the guest session starts and the app opens instead of bouncing. Only the exact `pr-<digits>-<worker>` shape on workers.dev is trusted (`apps/api/src/config/origins.ts`). Previews still share the production database, so guest accounts made while testing are real rows
- [ ] TODO, parked by you: the Concierge ("Add as task", S-R1-058 and friends). Not started until the main features are ready
- [ ] Housing amounts must be in the currency chosen in the profile (S-R1-022). Settings (S-R1-081) now lets people change it, with a notice that nothing is converted
- [ ] **PR #34 (batches 12 to 14): read before merging.** It adds migrations 0007 to 0012 (usage counters, conversations, geocode and place caches, saved places); deploy applies them on merge, nothing to run by hand. Do not merge until its CI is green
- [ ] **Geoapify key (S-R1-026):** until you create it, geocoding, place search and city suggestions answer from a built-in demo list (12 cities, labelled "Demo data"). Put the key in as `GEOAPIFY_API_KEY` (Worker secret) and turn on the `placesLiveEnabled` flag only after reading the Geoapify terms; the places screen already shows the required credit line for live data
- [ ] **AI keys and chains:** set `AI_CHEAP_CHAIN` and `AI_STRONG_CHAIN` in the Worker vars when you are ready. Never put a free-tier Gemini key in them (free tiers may train on prompts); until then every AI feature falls back to the built-in rules and the heuristic provider
- [ ] **Worker CPU trial (S-R0-043) is the main blocker for R1.** The concierge endpoint (S-R1-058) and everything after it (plan enhancement, housing explanation and paste, the concierge screen, OpenAPI, analytics events, the end-to-end journey) wait for it. Its guide is [S-R0-043](docs/human-tasks/S-R0-043.md)
- [ ] **PostHog (S-R1-083):** analytics events (S-R1-084 to S-R1-086) wait for the project and key
- [ ] **Emergency numbers:** the table in the domain package still says `reviewedBy: "PENDING"`; someone who knows each country should check it before launch
- [ ] **Delete the legacy prototype (S-R1-093)** is blocked until S-R1-058, S-R1-074 and S-R1-080 are done; nothing for you to do yet
- [ ] Try the new screens with a seeded account: copy `apps/api/.dev.vars.example` to `.dev.vars`, run `pnpm dev`, then `pnpm --filter @slj/api seed:dev` (S-R1-092) and sign in as `alex@example.test`
- [ ] Places (S-R1-079) and Settings (S-R1-081) are real screens. Click through each on a phone-sized window and tell me what feels clumsy
- [ ] **New start flow (ADR-0034, PR pending):** onboarding is now route on flag-and-photo tiles, five one-tap questions, then an optional name and email, then a "Your plan is ready" screen (`/welcome`). Merging applies migration 0015 (`relocation_profile.intake`, `profile.contact_email`); nothing to run by hand. The PR preview shares the production database without that migration, so the app errors there until it is applied: either merge and try the live app, or apply 0015 early (two added empty columns, safe for the current live code) with `pnpm --filter @slj/api exec wrangler d1 migrations apply slj-prod --remote`
- [ ] Start flow business calls to confirm or change (ADR-0034): no visa or cost content; money bands in US dollars; budgets moved out of the start (Housing asks); a takeoff window becomes an estimated arrival date; moving within one country is allowed
- [ ] Start flow: the email is saved but nothing is sent. Choose a provider when you want "email me my plan" ([guide](docs/human-tasks/chore-choose-email-provider.md)), and add the contact email to the privacy notice before launch
- [ ] Start flow: the five answers are saved but do not change the plan yet. Next stories: tasks by purpose and work situation, family tasks, money tips by band
- [ ] The AI eval harness runs in CI (`pnpm evals`, 70 golden cases: 45 safety, 25 quality) and fails the build on any regression (S-R1-062 to S-R1-064)

- [ ] Open access (ADR-0033): merging applies migration 0013 automatically. Then open the live app in a private window and check you land on onboarding with no sign-in
- [ ] Open access: watch new-user counts and AI spend for a week; if bots appear, add a Cloudflare rate-limiting rule on `/api/auth/sign-in/anonymous`
- [ ] Open access: the privacy notice (`/legal/privacy`) still says people sign in with Google; add a guest-session line (S-R2-024)
- [ ] Open access: guests lose their plan if they clear cookies or switch device; "save your plan" (link to Google or email) is the next story to write

### Landing page
- [ ] Opening animation: see Decisions needed
- [x] Published: <https://slj-site.landed.workers.dev> (headers and 404 checked 2026-12-01, S-R2-056 AC2)
- [x] Website is now a set of pages (ADR-0035, PR #41): Home, How it works (the Landed animation and the old landing page), Destinations (world map), City guides, Resources, Pricing, and a **My plan** button. Plan and next threads: [`docs/plan/site/WEBSITE_PLAN.md`](docs/plan/site/WEBSITE_PLAN.md); one section per feature: [`docs/plan/site/FEATURES.md`](docs/plan/site/FEATURES.md)
- [x] `features.housing` is on (the housing screens are on `main`)
- [ ] When the Plan screen ships, set `features.plan` in `apps/site/src/content/landing.ts` and `plan-phases` in `feature-catalog.ts` together; add Privacy and Terms links after S-R1-082; check motion in Safari
- [x] Destinations and city guides link into onboarding with the city filled in (`/onboarding?to=…`, PR 40's deep link)
- [x] Home opens with the move-plan flight card on the world map; the "From pin to porch" 12 s loop follows it (ADR-0037, storyboard and how to re-render in [`docs/plan/site/HOME_HERO.md`](docs/plan/site/HOME_HERO.md)); "What you can do here" cards show credited city photos instead of blurry screen images
- [ ] Home animations: watch them on a real phone and in Safari (60 fps, Pause, reduced motion), and swap a photo in `src/content/hero.ts` if another city should be at the door
- [ ] Decide one name for the header and the hero ("Student Life Journey" vs "Landed")

### Resources page (founder: build now, with the current release; decided 2026-12-03)
- Stories S-R2-063 to S-R2-072 keep their R2 IDs and are built early, as the landing page was
- Founder decisions: logos are each site's own icon, fetched once and committed (permission risk accepted; S-R2-064); first city hubs are Phoenix, New York, Boston, Bay Area, Los Angeles, Chicago, Dallas and Seattle
- No Pause buttons on moving parts of the site; hover or focus stops them, reduced motion stills them. Touch users cannot pause (WCAG 2.2.2), accepted (founder, 2026-12-03)
- Page size budgets (founder, 2026-12-03): Resources 90 → 120 → 130 KB; home 60 → 80 KB, for the animated sections; home 80 → 96 KB on 2026-12-09 so both Home animations fit (see Decisions needed)
- [ ] Give a contact address for brands that want their icon removed (S-R2-064 AC2)
- [ ] Open each subreddit on `/resources` once (Reddit refuses automated checks)
- [ ] Not covered by any story yet: ratings and comments

### Security and housekeeping (human chores, each has a guide)
- [ ] [Cloudflare token](docs/human-tasks/chore-roll-cloudflare-token.md): rolled 2026-12-03; still to do: update the GitHub secret and prove a deploy
- [ ] [Protect `main`](docs/human-tasks/chore-protect-main-branch.md)
- [ ] [Old preview resources](docs/human-tasks/chore-delete-old-preview-resources.md): Worker and D1 database deleted; still to do: GitHub `preview` environment and `PRODUCTION_URL` variable
- [x] [Google OAuth redirect URIs](docs/human-tasks/chore-google-oauth-redirect-uris.md) updated (2026-12-03)
- [ ] Remove the old execution log: `docs/plan/EXECUTION_LOG.md` was slimmed to a generated ledger and its detail moved into each story's section 12. Once you have checked those records, delete the file (needs a `tracker.py` change, since it generates the ledger and keeps batch membership there, and updates to `EXECUTOR_PROMPT.md`, `CLAUDE.md` and this file)
- [ ] Review the key ADRs (platform, data/DB, ORM, auth, stack-fit gate ADR-0000)

### Planning
- [ ] Write remaining stories S-R3-033..040 and S-R4-001..009, then `tracker.py sync`
- [ ] Generate `12_BACKLOG_INDEX.md`, run the review checklist, write `99_FINAL_REPORT.md`

---

## 5. Releases
| Release | Theme |
| --- | --- |
| R0 | Walking skeleton: auth and one end-to-end slice, deployed, CI. Built and live; open checks deferred |
| R1 | Core promise: AI plan, tasks, housing math, places, concierge |
| R2 | Installable and trustworthy: PWA/mobile/desktop shells, offline, privacy. Landing page built early (S-R2-056, 057) |
| R3 | Launch and learn: stores, go-to-market, referrals, scaling rehearsal (32 of 40 stories written) |
| R4+ | Deferred agents (connectivity, transport, food, safety, health…). Parked; 9 stories not yet written |

Counts per release are in section 1. 236 of 253 stories are on disk; 34 ADRs (ADR-0000 to ADR-0033).

### Resolved decisions
| Decision | Outcome |
| --- | --- |
| Which MVP doc is the plan of record | Focused MVP for product intent; long MVP is the vision doc. Both carry banners (S-R0-046) |
| Preview and production, or one app | One app (`slj-production`) until real traffic justifies a second environment (ADR-0028, 2026-12-01) |
| Code owner for `.github/CODEOWNERS` | None assigned (2026-12-01) |
| Finish R0 before R1? | No: S-R0-043, 044, 045 and 047 are deferred and R1 starts now (founder, 2026-12-01) |
| Where status lives | Here (this file), generated from the tracker; `docs/BOARD.md` merged into it (2026-12-02) |
| Housing tasks after arrival vs pre-arrival tasks while housing is SEARCHING | Phase-aware: before arrival the +25 housing blocker goes to pre-arrival housing tasks, on and after arrival day to post-arrival ones (founder, 2026-12-03; built, PR pending) |
| Where Housing lives in the mobile bottom tabs | A sixth tab (Home, Plan, Tasks, Housing, Places, Chat); fits at 320 px, so Places stays (founder, 2026-12-03; built, PR pending) |
| Signed-out visitors on the app's `/` | ~~Go to the landing page~~ Superseded 2026-12-05 by open access below |
| Sign-in | **Open access**: nobody signs in; every visitor gets a guest session and goes straight to onboarding. Google stays configured with no screen (founder, 2026-12-05; ADR-0033) |
| ReLoc feature decisions (D1 to D25) | Adopt, adapt or reject per `docs/research/reloc-to-landed-feature-spec.md`; D1 done as open access, the rest wait for stories (2026-12-05) |

### Repo snapshot (verified 2026-12-01)
| Area | State |
| --- | --- |
| Layout | pnpm workspace: `apps/api`, `apps/web`, `apps/site`, `packages/*`; old Next.js prototype in `legacy/prototype/` |
| Stack | Hono on Cloudflare Workers, D1 + Drizzle, Better Auth with Google, Vite + React web app, Astro landing page, TypeScript, Zod |
| Tooling | ESLint, Prettier, dependency-cruiser, Husky + commitlint (subjects end with `(S-Rn-NNN)` or `(no-story)`), Node 24 via mise |
| CI and deploy | `ci.yml` (job `verify`), `deploy.yml` after CI passes on `main`, `preview.yml` on pull requests |
| Live | App `https://slj-production.landed.workers.dev` (ADR-0028), landing page `https://slj-site.landed.workers.dev` (ADR-0029) |

---

## 6. Changelog (newest first)
- 2026-12-09 — **A shorter plan, plus Visa, Rule changes and Documents tabs** (no-story, founder's 8-point brief; PR pending). **Plan:** 19 core steps instead of 55+, shaped by the route: an international move adds the visa, entry record, registration, tax ID and money-abroad steps; a domestic move adds address change and licence and voter steps; trivial steps (check into the hotel, buy water, keep in touch) are gone. Existing users' plans refresh once on their next visit (the template set is part of the plan hash): finished steps stay done, dropped ones are dismissed. **Visa** (`/visa`): 12 countries, the government's own checker first, then routes by purpose (study, work, family, visit), after-arrival registrations and where official news is posted. **Rule changes** (`/rules`): a dated timeline per country (US D/S rule vacated, H-1B $100k fee blocked, Canada 2026 study cap, UK graduate route to 18 months, Australia AUD 2,500 fee and more), each with its official source and status (coming soon, in effect, blocked by a court). **Documents** (`/documents`): the papers the route needs, as a checklist with progress, kept out of the to-do list. **Tasks:** category filter chips with photos and counts, a Must-dos only switch, a photo on every row. **Home:** "Recommended for you" (up to four photo cards ranked by route, housing, documents, the newest rule change and arrival date) and a "Your move kit" row. **Housing:** rental sites, student halls and renter-rights links per country. **Phones:** four tabs (Home, Tasks, Housing, Visa) plus a More sheet of photo tiles for Plan, Places, Documents, Rule changes and Settings. Every external link is an official page with a source chip; links behind bot walls show "not checked yet" instead of a date. Screens never give visa or legal advice: each ends with a line saying so. Screenshots: `/mnt/project-files/app-upgrade/` in the project. **What you need to do:** open the preview as an international mover (India to Canada) and a domestic one (Chicago to Austin), read your own country's Visa and Rule changes pages once, then merge. **Upkeep:** rule changes go stale; re-check `packages/domain/src/content/rule-changes.ts` monthly (bump `RULES_REVIEWED` in `rules-screen.tsx`) and run `node packages/domain/scripts/check-guide-links.mjs` to find dead links.
- 2026-12-09 — **Home keeps both animations** (no-story, PR 50; founder: "Can we have both"): the old move-plan flight card is back and opens Home again ("more catchy", so it goes first), on the dotted world map, with the h1 "Your whole move, in one plan."; "From pin to porch" now follows it as the second section and plays only once it is on screen. Its first route is now DEL → New York, and every destination (New York, Sydney, London, Berlin) shows its photo in the card, with credits beside it (Sydney, London and Berlin are new Commons covers in `public/cities/`). The photos cross-fade with the departure-board flip; Pause, a resting pointer and reduced motion still it. Home's budget goes from 80 to 96 KB (about 90 KB now, 27 KB gzipped). **What you need to do:** look at the preview and merge PR 50.
- 2026-12-09 — **"From pin to porch" on Home** (no-story, ADR-0037; founder's brief): a 12-second loop at 120 BPM behind and beside the headline. A pin drops, its route draws, the route grows into streets, the map tilts into 3D and a skyline rises with New York, Seattle and Los Angeles photos in its windows, the windows become a Boston move plan that ticks off, the plan folds into a front door that opens on Boston, and the door shrinks back into the pin. "Pack light. Land ready." stamps a word a beat; the wordmark and Start your move stamp at the end. One pure `seek(t)` (`components/hero/scene.ts`) draws every frame with transform, opacity and clip-path only; desktop and phone have their own compositions; it pauses off screen, in a hidden tab and on Pause, and reduced motion gets the still door-open frame with Play. Home now ships one script (Preact, not React, to stay in budget: see Decisions needed): hero JS 27.4 KB raw, about 11 KB gzipped; Home 75 of 80 KB, and the budget test now counts imported chunks. Also: **What you can do here** was rebuilt, because its screen images were small and pixelated: each card now shows a sharp credited city photo with the live detail (chips, countdown, cost) on a solid panel, in a 6-column grid. Beat frames and a 1080p60 MP4 with a soundtrack: `docs/media/home-hero/` (re-render with `scripts/render-hero.mjs`). **What you need to do:** watch the loop on the PR preview (desktop and phone), then merge; nothing to configure.
- 2026-12-09 — **One common layout for every city guide** (no-story, PR pending): all 8 guides now follow the same 12 chapters in the same order, so a new city is one data file. A photo cover with four rolling numbers (1-bed rent, population, July high, minimum wage), a sticky chapter rail, then: Is it for you? (great fit / think twice), Meet the city (facts, a 12-month temperature chart, what to pack), Money (HUD rents as growing bars, sales and income tax, minimum wage), Neighbourhoods (swipeable photo cards), Getting around, Campus and careers (international offices, big employers, job boards, OPT/CPT, H-1B data hub), Rules newcomers trip over (broker fees, renter rights, cannabis, recycling, local quirks, each with its official page), Food (plus Yelp searches by cuisine and "taste of home" grocery searches), People, News and official city accounts on Instagram, YouTube, Facebook, X and TikTok, Safety and paperwork, and Your first week. The Resources loop from How it works closes every guide. Every number shows its source and date (HUD, NOAA, Census, state and city offices); 56 new credited Commons banner photos, each looked at. Motion is CSS only and stops under reduced motion. **What you need to do:** read your own city's numbers once on the preview, and tell me any photo to swap. Minimum wages and sales tax change every January and July: re-check them then. Details: [`docs/plan/site/CITY_GUIDES.md`](docs/plan/site/CITY_GUIDES.md)
- 2026-12-08 — **Start flow 500 on the PR 46 preview fixed** (R2, S-R2-036): "Continue without email" showed "We couldn't save that" on the preview because migration 0018 added a column to `profile` and previews run new code on the live database before migrations apply, so every profile read failed. The reminder bookkeeping now lives in its own `reminder_scan` table, so only reminders touch new schema; checked on a local database that stops at 0017. Also made the app-shell focus test wait for focus: it flaked on main at the PR 44 merge, CI went red, and Deploy was skipped, so production still runs 17e0f9b without migrations 0016 and 0017. **What you need to do:** merge PR 46 (or run Deploy by hand on main); a green CI on main then deploys and applies 0016, 0017 and 0018 together.
- 2026-12-06 — **A browser test covers the whole journey** (R1, S-R1-089): one run as a first-time guest goes from the start flow through the dashboard, Settings budgets, Plan, Tasks and Housing (online and offline) to a saved option and a moved arrival date, on a phone-size and a desktop-size browser, and checks that nothing leaves localhost. 10 of 10 repeat runs passed. It also caught a real bug that is fixed: the desktop sidebar showed a guest's made-up placeholder email; it now says Guest. Paste-a-listing and concierge steps wait for those features.
- 2026-12-06 — **Housing numbers work offline** (R2, S-R2-007): Run the numbers now computes the monthly cost, move-in cash, verdict and flags on the device with the same code the server uses, so it works on a plane or with a bad signal. Online, the server double-checks in the background and wins if it ever differs (a Sentry warning `housing_parity_mismatch` would mean the two drifted; a test pins them for 50 generated inputs). Saving and removing a place still need a connection and say so. To check after merge: airplane mode, open Housing, run the numbers.
- 2026-12-06 — **Reminders in the app** (R2, S-R2-033, 034, 035, 036; migration 0018): a bell in the top bar and sidebar opens a Reminders panel. Every 15 minutes a job creates the one reminder that is due (a week out if high-priority tasks are open, two days out, arrival day, day three if the first week is behind, end of week one), only between 08:00 and 20:59 where the person is going, and never naming the city, an amount or a task. Included in Your data and purged after 90 days. Email and push delivery are not built (they need the provider choices under Needs you). To check after merge: the Worker log line `event: reminders` every 15 minutes.
- 2026-12-06 — **The Plan tab is a real screen** (R1, S-R1-074): a summary, four phase tabs (Before, 24 hours, 7 days, Ongoing), a first-night note for late arrivals, a seven-day list with Today marked, and Regenerate. Before this the Plan tab showed an empty page. Also: the Chat tab is hidden until the concierge flag is on (it opened an empty screen; the flag now defaults to off), and each screen sets the browser tab title.
- 2026-12-08 — **Photos on every city guide card** (no-story, PR 47; founder's new hard rule, now in `CLAUDE.md` under Images): 106 photos from Wikimedia Commons (CC0, public domain, CC BY, CC BY-SA) for every transit system, food area, campus and neighbourhood in the 8 guides, each credited under the picture and committed (5 MB in `apps/site/public/guides/`). `fetch-guide-photos.mjs` fetches them; a test fails a card without one. I looked at every photo and re-fetched the wrong ones (the first automatic pass put a capybara in Jamaica Plain), but a few are still only roughly on topic (for example the Allston food card). What you need to do: skim the photos on the preview and tell me any to swap. Not yet covered by the rule: the Home, Destinations and app screens (a later pass).
- 2026-12-06 — **Interactive city guides** (no-story, PR pending): all 8 guide cities now have five tabs (Getting around, Food, Community, Neighbourhoods, Essentials) with expandable cards, budget and trait filters, line chips, Michelin Guide links, and a source and last-checked date on every link. Facts sit in one typed file per city (`apps/site/src/content/guides/`), so a new city is one file. No script, tokens only, so the Wayfarer theme restyles it. Not done on purpose: no WhatsApp or Telegram invite links (none can be verified from here; each city shows a "Group submissions open soon" slot, see [chore-city-guide-groups](docs/human-tasks/chore-city-guide-groups.md)), no rents or prices, no named restaurants (areas by budget plus the live Michelin pages). Michelin answers scripts with 202, so open those links by hand when re-checking. What you need to do: read the content once for anything you know to be wrong; pick a contact route for group submissions. Details: [`docs/plan/site/CITY_GUIDES.md`](docs/plan/site/CITY_GUIDES.md)
- 2026-12-06 — **Works offline, installable** (R2, S-R2-001, 002, 003, 005, 006): the app has a manifest and icons, a service worker that keeps the app shell, and a per-account saved copy (IndexedDB, 7 days) of the dashboard, tasks, plan, move details, housing options and places, so it reopens offline with its data and the destination photo. An Offline bar says how old the data is, a never-opened screen says You're offline, a Reload bar offers new versions, and an Install bar (second visit, 14-day Not now, iPhone steps) plus a Settings row install it. No API answer is cached by the worker; sign-out and account deletion clear the saved copy. Also moved the guest-plan hand-over into the db layer (depcruise). Not built: offline outbox, offline housing math (S-R2-004, 007), install analytics events. After merge: check a real phone install; theme and manifest colours follow the Wayfarer PR.
- 2026-12-06 — **Save your plan with Google** (R2, S-R2-060, adapted to open access): guests see a Keep your plan safe card in Settings with Save with Google. Signing in moves their plan, tasks, housing numbers, saved places and chat to the Google account; an account that already has a plan keeps it (nothing is merged). If a move fails nothing is lost: the guest is no longer deleted by the sign-in. What you need to do: try it once on the live app, as a guest, and open the same account on another browser. I could not run a real Google sign-in here, only the server side through email sign-up
- 2026-12-06 — **Send feedback** (R2, S-R2-059; migration 0017): Settings has a Help us improve section. People pick Problem, Idea or Something good, write up to 1,000 characters (no card numbers: those are refused), and it lands in a `feedback` table with the screen they were on; ten a day each. It is in the data download and goes when the account goes. To read it: `wrangler d1 execute slj-prod --remote --command "select kind, message, screen, platform, datetime(created_at/1000,'unixepoch') as at from feedback order by created_at desc limit 50"`. Not built yet: the one-time "How did you hear about us?" card
- 2026-12-06 — **The plan follows your five answers** (no-story, ADR-0034 follow-up): 15 new steps appear only when they fit. Study: orientation dates, the route to your first class, student offers. Job waiting: first-day details, a commute test. Job hunting: refresh your CV for the city, a quiet place to apply from, one local meetup. Own business: where you will work. Partner or family: share the plan, split the first week. Solo: a check-in time with home. Under 5K: write down month-one fixed costs, find the cheapest grocery store. Under a month to go: pick the three must-dos. They are things to find out or write down, never visa, legal, tax or investment advice (a test scans the words). Someone who skipped the questions gets the old plan unchanged. The plan-ready screen's "What we planned around" is now true
- 2026-12-06 — **Retention and an honest privacy notice** (R2, S-R2-021): a daily job at 03:00 UTC deletes chat messages after 90 days, failed events after 30, expired caches, security-log entries after 12 months and guests whose session ended over 90 days ago (about four months after their last visit) together with their plan. Signed-in accounts are never touched by it. The Privacy Notice now says what the app does (guest session, optional email, download and delete in Settings, these periods); it is still a beta draft. What you need to do: the reviewer step for the privacy and terms text (S-R2-024, `docs/human-tasks/S-R2-024.md`). Analytics consent by region (S-R2-023) waits for PostHog (S-R1-083)
- 2026-12-06 — **Your data** (R2, S-R2-018, 019, 020, 022; migration 0016): Settings has a Privacy section. Download my data gives a JSON file of everything stored (three a day); Delete my account needs the word DELETE and removes everything at once; accounts that signed in also get Sign out everywhere. Guests can do both without signing in again. An audit log (`audit_log`) records sign-ins, exports, deletions and consent changes under a hash, never a name or email. What you need to do: nothing for now. Later: PostHog person deletion when analytics is switched on; the retention purge (S-R2-021) deletes audit entries after 12 months
- 2026-12-06 — **Dashboard redesign** (R2, S-R2-009, 010, 011): a Life readiness score (0 to 100, weighted by category and task priority, with a stage: Survive, Settle, Discover, Thrive) comes from the dashboard endpoint (flag `readinessEnabled`, on by default; set it off to hide). The dashboard opens with the destination photo and the big day count, then the readiness bar and a nine-tile My life grid; each tile opens Tasks filtered to that area. Ticking a task shows the new score in the toast. Nothing needed from you but a look on a phone. Known rough edge: the sidebar shows a guest's generated email as the name
- 2026-12-06 — Start flow fixes from Amar (no-story, PR pending): a "Continue without email" button on the last step; when the age box is missing, a message sits right above the button and the page scrolls and moves focus to the box (on a phone the old note was easy to miss, so the flow looked stuck); Back on the last step no longer sends the plan (buttons inside the form defaulted to submit)
- 2026-12-05 — **New start flow** (ADR-0034, no-story, PR pending): onboarding rebuilt from Amar's ReLoc screenshots. Route on 12 flag-and-photo tiles with cities and "Somewhere else"; a boarding-pass panel that fills in (airport codes, a plane crossing); five one-tap questions with "Your answers" and Edit; optional name and email (no account); a "Your plan is ready" screen with the destination photo, a plane arc, days to landing, task count and the first step. Budgets left the start (Housing asks; the API no longer needs a housing budget while searching). The dashboard greets by the name typed. Migration 0015. Design reference and photo credits in `docs/design/start-flow/`
- 2026-12-05 — Website round 2 from Amar (PR #41): Resources joins the nav; the Landed animation moves to How it works; Home gets a move-plan card whose example routes shuffle on flipping departure-board tiles while a plane flies the arc (Pause switch, still under reduced motion), twelve popular destinations with flags that open onboarding, and feature cards with real screens of the app. ADR renumbered to 0035 (the start flow took 0034)
- 2026-12-05 — **Website pages and navigation** (ADR-0035, no-story, PR #41): the site gets a nav bar (Home, How it works, Destinations, City guides, Pricing, My plan; a Menu on phones). Home is new (opening animation, "Your whole move, in one place", nine feature cards marked Ready or Coming soon, world map teaser). The old landing page is now `/how-it-works`. Destinations is a dotted world map that zooms to a continent, with 31 cities in 6 continents; the 8 US cities have guide pages with reserved Neighbourhoods, Costs and First week sections. Pricing says free. Cities open onboarding with the city filled in. All CSS, no new script. What you need to do: review and merge the PR, then click through on a phone
- 2026-12-05 — **Open access** (ADR-0033, no-story): the sign-in screen is gone; every visitor gets a guest session (Better Auth anonymous plugin, migration 0013 adds `user.is_anonymous`) and lands on onboarding. Settings shows guests a note instead of an email and no Sign out. ReLoc feature spec added (`docs/research/reloc-to-landed-feature-spec.md`); affected R2 stories listed in `PLAN_ISSUES.md`
- 2026-12-05 — Journey scroll story shortened (no story, PR #36): the pinned stretch was about 1.3 screens of scrolling, which read as a long dead pause before the next section. It is now about half a screen. If it still feels like a delay, the next step is to drop the pin and keep the plain fan-in
- 2026-12-05 — Second pass on Amar's landing bugs (no story, PR #36): the hero replays on hover only once it has finished (moving over it while it plays does nothing; covered by a new e2e test); the journey scroll story was rebuilt so the title and cards pin together with no empty gap, and the pan now moves by a plain percentage so it can run on the compositor (the old `calc()` and container-unit pan likely forced the main thread, which is what lags under a mouse wheel). I could not reproduce the lag in a headless browser (frames were steady), so please re-check it on your computer
- 2026-12-05 — Phone and desktop fixes from Amar (no story, PR pending): Resources link is back in the phone header (the brand name wraps to two lines); the landing journey pan no longer lags on a mouse wheel (scroll snapping removed); the hero animation plays once instead of looping and replays when the pointer enters it (Replay and Pause buttons stay for touch and WCAG). The landing page now ships one small script for the hover replay, so `index.html` was added to `apps/site/test/script-pages.json` (ADR-0031 allows listed pages only; say if you want it gone)
- 2026-12-05 — Scroll motion pass (no story, PR pending), three feature commits: (1) landing page scroll story: the journey section pins and its three phases pan sideways as you scroll, with a parallax disc, a progress meter and soft section snapping, CSS only; (2) Tasks screen: scroll progress bar, sticky phase jump bar with scroll spy, rows that rise in once, smooth anchors; (3) Dashboard canvas image sequence (60 frames drawn in code, lazy loaded) that scrubs with the scroll, and Places infinite scroll with a Show more button. Not done: Lenis-style smooth scrolling (CSS smooth scroll only), list virtualization (lists are capped at 50, so it would add code for no gain; do it for housing listings), IntersectionObserver on the landing page (it may not ship script, ADR-0031). Needs you: look at all three on a real phone and desktop; landing page needs a browser with scroll timelines (Chrome, Edge, Safari 26)
- 2026-12-05 — Added the `ponytail` and `unslop` plugins at project scope (`.claude/settings.json`) and a "which skill when" table in `CLAUDE.md`; reviewed the 17 existing skills (see the PR). `hallmark` and `@lucasmarkes/hairline` were considered and not added (no-story)
- 2026-12-05 — Batches 12 to 14 (R1, PR #34): usage counters and budgets, the whole AI package (providers, guardrails, agents, orchestrator, memory), AI evals in CI with 70 golden cases, geocoding, places search and cache, essential and saved places APIs, destination autocomplete, core AI tools, the three-step onboarding wizard, the Places and Settings screens, and the dev seed script. The concierge endpoint and what follows it wait for the Worker CPU trial (S-R0-043); analytics waits for PostHog
- 2026-12-04 — Batch 11 (R1): profile preferences API (S-R1-022), age attestation and consent (S-R1-032), legal pages (S-R1-082), animated dialog (S-R1-070), housing options API (S-R1-024), housing compare view with animated budget meters (S-R1-078); PR #31 (ideas inbox, docs) merged first
- 2026-12-03 — Housing mobile tab, phase-aware housing ranking, signed-out visitors and sign-out go to the landing page (no story; PR pending). Nothing needed from you: `VITE_SITE_URL` is optional and defaults to the live landing page
- 2026-12-03 — Resources groups are drifting rows (wheel scrolls a hovered row); Pause buttons removed; home city photos loop slowly; 15 animation skills added to `.claude/skills/` (no-story, PR 30)
- 2026-12-03 — Animated front page and Resources: tips ticker, city slideshow, group reveal on scroll, brand marks on city links (Simple Icons for six sites), home "Everything else" section with city photos and moving site marks, step cards (no-story, PR 30)
- 2026-12-03 — Resources page rebuilt (batch 10): city hubs with photos, 69 sites in 12 groups with icons, search, saved list, needs picker, motion, weekly link check
- 2026-12-03 — Resources page stories (S-R2-063 to S-R2-072) pulled into current work; founder chose fetched site icons and eight US city hubs
- 2026-12-03 — Competitor review of ReLoc (`docs/research/competitor-relocapp.md`): 14 gaps with fit to our plan; top six added to `docs/IDEAS.md` quick capture
- 2026-12-03 — `docs/CHALLENGES.md` and `docs/IDEAS.md` added: real-life problems to understand and ideate on, and new ideas to talk through before they become stories (challenge → idea → story)
- 2026-12-03 — Human tasks: Google OAuth redirect URI updated; old `slj-preview` Worker and database deleted; Cloudflare token rolled (GitHub secret still to update)
- 2026-12-02 — Workflow reorganised: this file is the single source of truth (board merged in), `docs/human-tasks/` holds a guide per human task, `EXECUTION_LOG.md` is a slim ledger, each story keeps its own execution record (section 12), `tracker.py render` regenerates the views
- 2026-12-01 — Public Resources page on the landing site (PR #26, no story): `/resources` lists 55 sites in 10 groups with jump links, no sign-in; header and footer links; the app is unchanged
- 2026-12-01 — PR #23 merged: `.gitleaks.toml` allows the baseline plan template keys. PR #21 (S-R1-005 to 010 built separately) merged before #20; #20 kept its implementation when `main` was merged in
- 2026-12-01 — R1 batch 09 (PR #27): cron outbox dispatcher (S-R1-015) and relocation settings endpoint (S-R1-021)
- 2026-12-01 — R1 batch 08 (PR #20): task and plan tables, transactional outbox, idempotency keys, onboarding writes the baseline plan, `/api/v1/tasks` and `/api/v1/plan`, ranked dashboard, the Tasks screen and the real Dashboard
- 2026-12-01 — Cloudflare `workers.dev` subdomain changed to `landed`: `APP_BASE_URL`, the landing page's app link and site URL, tests and docs now use `*.landed.workers.dev`
- 2026-12-01 — R1 batch 07 (PR #19): money value object, housing cost and verdict rules, `POST /api/v1/housing/evaluate`, shared web states and the `/housing` screen
- 2026-12-01 — Founder deferred the open R0 stories (S-R0-043, 044, 045, 047) and moved on to R1
- 2026-12-01 — PR #16 merged: preview links on every pull request (ADR-0030)
- 2026-12-01 — PR #15 merged: all six landing page scenes with scroll motion; landing page published (`DEPLOY_SITE` `true`)
- 2026-12-01 — Landing page built in `apps/site` as its own Worker (ADR-0029): S-R2-056 and S-R2-057 `DONE*`
- 2026-12-01 — One deployed environment (ADR-0028): `preview` removed; `main` deploys to `slj-production`
- 2026-12-01 — R0 batches 04 to 06: sign-in and dashboard screens, deploy workflow, Sentry, Playwright smoke test, runbook; app deployed
- 2026-11-30 — R0 batch 02: auth, API client `me()`, onboarding and dashboard endpoints, app shell, security headers
- 2026-11-20 — R0 batch 01 (PR #2): workspace, toolchain, domain and contracts packages, API Worker, config, error envelope, logging, D1/Drizzle, Better Auth schema, web scaffold, design tokens, primitives, i18n, CI, dependency boundaries, commit hooks
- 2026-11-20 — Planning package merged to `main` (PR #1: ADRs, docs 01–15, 236 stories, executor prompt, tracker)
- 2026-11-14/15 — Architecture finalized, stories created, scaling ladder defined; executor hand-over built
