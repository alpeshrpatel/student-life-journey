# ADR-0033 — Open access: every visitor gets a guest session, nobody signs in

**TL;DR**
1. The app no longer asks anyone to sign in. A visitor without a session gets a guest account automatically (Better Auth `anonymous` plugin) and goes straight to onboarding.
2. Everything works for guests: plan, tasks, housing, places, settings. Their data is tied to a session cookie on that browser.
3. Google sign-in stays configured on the server but has no screen. Accounts that signed in before keep working and can still sign out.
4. Founder decision, 2026-12-05: "make it free, disable the sign-in feature so everyone can visit and get free recommendations".
5. Reversal cost S: put the sign-in screen back from git history and route signed-out visitors to it again. Guest users stay valid.

| Field | Value |
|---|---|
| Status | Accepted (2026-12-05) |
| Deciders | Founder |
| Supersedes | The sign-in gate in S-R0-023 and the 2026-12-03 rule "signed-out visitors on `/` go to the landing page" |
| Related | ADR-0005 (Google sign-in), `docs/research/reloc-to-landed-feature-spec.md` D1, `docs/IDEAS.md` G1 |

## Context
The competitor review found that building a plan before any sign-up is the strongest conversion pattern (ReLoc: "no sign-up"). Landed's "aha" (`02_PRODUCT_STRATEGY.md`) is ranked priorities within 90 seconds; a Google screen in front of it costs people. The founder chose full open access rather than a device-only guest plan.

## Decision
- `apps/api`: `anonymous({ emailDomainName: "guest.landed.invalid" })` in `createAuth`; migration `0013_guest_user` adds `user.is_anonymous`. `/api/v1/me` returns `user.isGuest` and a null name for guests. All routes are unchanged: a guest session is a normal session.
- `apps/web`: `SessionProvider` calls `POST /api/auth/sign-in/anonymous` once when `/me` answers 401, then loads `/me` again. If that fails it shows "We couldn't open Landed" with a retry, never a loop. `/signin` and `/` both go to onboarding or the dashboard; the sign-in screen is deleted. Settings shows guests a note instead of an email and hides Sign out (signing out would lose the plan).
- `apps/site` is unchanged: its "Open the app" links still point at `/signin`, which now opens the app.

## Consequences
- **Data lives with the cookie.** Clearing site data, another browser or another device starts a new, empty guest. Settings says so. Linking a guest to a real account (Better Auth keeps the data with `onLinkAccount`) is future work.
- **Abuse surface.** Anyone can create users. Better Auth's built-in rate limit applies to `/sign-in/anonymous` in production; per-user AI budgets (S-R1-023) cap model spend per guest, not per person. Watch user growth and AI cost; add a Cloudflare rate-limiting rule on `/api/auth/sign-in/anonymous` if bots appear.
- **Stale guests.** Guest rows never expire today. S-R2-021 (retention purge) should delete guests with no session for 90 days.
- **Stories affected** (logged in `PLAN_ISSUES.md`, sections 1 to 11 untouched): S-R2-032 magic link, S-R2-046 and S-R2-047 native sign-in, S-R2-060 account linking, S-R2-018/019/020 data export and deletion, S-R2-021 retention, S-R2-024 privacy text, S-R1-089 core-journey e2e.
- **Privacy text** (`/legal/privacy`) still describes Google sign-in as the way in; it needs a line on guest sessions before public launch.
