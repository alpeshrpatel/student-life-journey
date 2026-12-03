# S-R0-023 — Build sign-in screen

**Status:** DONE · done · commit `55742ee05a` · PR https://github.com/alpeshrpatel/student-life-journey/pull/9   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R0 |
| Epic | Identity |
| Type | feature |
| Size | S (≤2 h) |
| Priority | P0 |
| Depends on | S-R0-018, S-R0-020, S-R0-022 |
| Blocks | S-R0-034, S-R1-082 |
| Executor tier | Tier-1 — one screen with specified states and copy |
| Platforms | web |
| Parallel-safe with | S-R0-024 to S-R0-027 |

## 1. Why
One tap on "Continue with Google" is the start of the 90-second path to the aha moment.

## 2. Context pack
- Relevant docs: `docs/plan/07_UX_DESIGN_SYSTEM.md` §2.1 (hierarchy, states, copy), §8 (tone).
- **Files to read first:** `apps/web/src/lib/auth-client.ts`, `apps/web/src/app/session.tsx`, `apps/web/src/ui/button.tsx`, `apps/web/src/i18n/locales/en/common.json`.
- **Files to create:** `apps/web/src/screens/signin/signin-screen.tsx`, `apps/web/src/screens/signin/signin-screen.test.tsx`, `apps/web/src/i18n/locales/en/auth.json`.
- **Files to modify:** `apps/web/src/app/router.tsx` (use the screen for `/signin`), `apps/web/src/i18n/index.ts` (register namespace `auth`).
- **Files you must NOT touch:** `apps/api/**`, `packages/**`.
- Env vars: none.

## 3. Design notes
- Behaviour: the button calls `authClient.signIn.social({ provider: "google", callbackURL: "/" })` (the library redirects the browser). While the call is pending the button shows `auth.signin.opening` and is disabled. If the promise rejects, or the URL has `?error=…` after a failed callback, show the error banner. When `navigator.onLine` is false, show the offline banner and disable the button. When the config flag `signupsOpen` is false, show the closed message under the button (existing users can still sign in).
- `auth.json` keys and English text: `signin.title` "Know what to do next.", `signin.lead` "Tell us where you're going and when. We'll show you what matters first.", `signin.google` "Continue with Google", `signin.opening` "Opening Google…", `signin.error` "Sign-in didn't finish. Nothing was saved — try again.", `signin.offline` "You're offline. Connect to sign in.", `signin.closed` "We're letting people in gradually. Leave your email on our site and we'll invite you.", `signin.legal` "By continuing you agree to the Terms and acknowledge the Privacy Notice.".
- Layout: single column, max width 420 px, flush left; brand mark (Lucide `MapPin` in a square `bg-accent text-on-accent` tile) and name; `h1` is the title; one primary button (`block`, size `lg`).
- Edge cases: double click (button disabled after the first); returning from Google with an error parameter; legal links render as plain text until S-R1-082 adds the pages.

## 4. Steps
1. Add `auth.json`; build the screen; wire the route.
2. Tests (mock `authClient.signIn.social`) → pass.
3. Manual with real Google credentials in `.dev.vars`: `pnpm dev`, open `/signin`, sign in → the browser returns to the app and `/api/v1/me` answers 200.
4. Commit: `feat(web): build sign-in screen (S-R0-023)`.

## 5. Acceptance criteria
- AC1: Given the default state, when the button is clicked, then `authClient.signIn.social` is called once with provider `google` and callback `/`.
- AC2: Given the call is pending, when rendered, then the button is disabled and reads "Opening Google…".
- AC3 (negative): Given the call rejects, when rendered, then an alert with the error copy is shown and the button is enabled again.
- AC4 (negative): Given `navigator.onLine` is false, when rendered, then the offline banner is shown and the button is disabled.

## 6. Tests to write
`signin-screen.test.tsx`: the four criteria; plus "has exactly one h1".

## 7. Verification commands
```bash
pnpm --filter @slj/web test && pnpm lint && pnpm typecheck   # expected: pass
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated (states: default, loading, error, offline, closed)
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR/.env.example updated if relevant
- [ ] Safety rules (spec §23) not violated

## 9. Stop conditions
- Google rejects the redirect URI in the manual check: stop; the redirect URI in S-R0-011 or `APP_BASE_URL` is wrong — report both values (without secrets).

## 10. Rollback / undo note
`git revert`.

## 11. Out of scope
Apple and magic-link buttons (R2); legal pages (`S-R1-082`).

## 12. Execution record

_Migrated from the old execution log on 2026-12-02. Entries written from now on follow the template in `docs/plan/EXECUTOR_PROMPT.md` (section G)._

**Entry 1 — first pass**

- **Result:** DONE*
- **When:** 2026-12-01T08:50Z · **Tier / size:** 1 / S · **Branch:** `exec/batch-04-r0`
- **Code commit:** `55742ee05a` — `feat(web): build sign-in screen (S-R0-023)`
- **Size of change:** 6 files changed, 229 insertions(+), 6 deletions(-); main areas: `apps/web/src/screens/signin/`
- **What changed:**
  - `/signin` shows the real screen: brand, promise, "Continue with Google", legal line.
  - Opening, error (rejected call, resolved error, `?error=`), offline and sign-ups-closed states.
  - New `auth` locale namespace.
- **Verification:**
  | Command | Result |
  |---|---|
  | `pnpm test` | domain 26, contracts 7, api-client 15, web 139, api 103 passed |
  | `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm depcruise` | pass |
  | rejection handling removed, then offline `disabled` removed | AC3 test, then AC4 test, fail as intended |
- **Acceptance criteria:** AC1 PASS — "AC1: starts Google sign-in once with callback /" · AC2 PASS — "AC2: while pending…" · AC3 PASS — "AC3: a rejected call…" · AC4 PASS — "AC4: offline…" · Step 3 (real Google sign-in) NOT RUNNABLE LOCALLY by the agent — needs the founder's Google account
- **Deviations:** (1) `signIn.social` also passes `errorCallbackURL: "/signin"`: Better Auth otherwise sends a failed callback to `/api/auth/error`, so the `?error=` banner could never show. (2) A call that resolves with `error` (the client's default instead of rejecting) shows the same banner. (3) `app/route-guards.test.tsx` (not in the file list) expected the placeholder heading "Sign in"; it now expects the screen's title. (4) The online/offline subscription is repeated from the onboarding screen because no shared hook is in the file list.
- **Follow-ups for the founder:** sign in once with Google at http://localhost:5173/signin. Pressing Back on Google's page may restore the button as "Opening Google…" from the browser cache; reload fixes it (not covered by the story).

**Entry 2 — follow-up: standard Google button**

- **Result:** DONE (closes the `DONE*` above)
- **Code commit:** `f42e23f074` — `feat(web): use the standard Google sign-in button (S-R0-023)`
- **What changed:** at the founder's request during the run, the button follows Google's light style: white, thin grey border, four-colour "G" (`apps/web/public/google-g.svg`), centred label; four `google-*` colour tokens.
- **Verification:** lint, typecheck, format, depcruise, build pass; web 151 tests passed; checked in Chrome.
- **Step 3 evidence:** after the founder signed in, the app showed onboarding, and the local database held one `google` account with a live session.
- **Deviations:** the story and design spec call for the primary (teal, flush-left) button; the founder's request replaces that. The label keeps the app font, not Google's Roboto.

### History
- 2026-12-02 — record migrated from the old execution log
