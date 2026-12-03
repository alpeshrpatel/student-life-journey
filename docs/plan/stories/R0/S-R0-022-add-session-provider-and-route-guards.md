# S-R0-022 — Add session provider and route guards

**Status:** DONE · done · commit `e48089d8af` · PR https://github.com/alpeshrpatel/student-life-journey/pull/4   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R0 |
| Epic | Identity |
| Type | feature |
| Size | S (≤2 h) |
| Priority | P0 |
| Depends on | S-R0-014, S-R0-021 |
| Blocks | S-R0-023, S-R0-028, S-R0-029 |
| Executor tier | Tier-2 — client auth state and redirects |
| Platforms | web |
| Parallel-safe with | S-R0-017 to S-R0-020, S-R0-024 |

## 1. Why
The app must know whether someone is signed in and onboarded before showing a screen, and send them to the right place otherwise.

## 2. Context pack
- Relevant docs: `docs/plan/07_UX_DESIGN_SYSTEM.md` §1 (route map); `docs/plan/adr/ADR-0006-session-and-token-model.md`.
- **Files to read first:** `apps/web/src/app/router.tsx`, `apps/web/src/app/providers.tsx`, `apps/web/src/lib/api.ts`, `packages/contracts/src/me.ts`; `legacy/prototype/src/app/(main)/layout.tsx` (redirect rule being replaced).
- **Files to create:** `apps/web/src/lib/auth-client.ts`, `apps/web/src/app/session.tsx`, `apps/web/src/app/route-guards.tsx`, `apps/web/src/app/route-guards.test.tsx`.
- **Files to modify:** `apps/web/src/app/router.tsx` (route tree below), `apps/web/src/app/providers.tsx` (wrap with `SessionProvider`), `apps/web/package.json` (add `better-auth@^1.7.23` for its client).
- **Files you must NOT touch:** `packages/**`, `apps/api/**`.
- Env vars: none.

## 3. Design notes
- Public interface (exact):

```tsx
// lib/auth-client.ts
import { createAuthClient } from "better-auth/react";
export const authClient = createAuthClient({ baseURL: window.location.origin });
// app/session.tsx
export type SessionState =
  | { status: "loading" }
  | { status: "signedOut" }
  | { status: "signedIn"; user: MeResponse["user"]; onboarded: boolean };
export function SessionProvider(props: { children: React.ReactNode }): JSX.Element;
export function useSession(): SessionState;
export function useSignOut(): () => Promise<void>;   // authClient.signOut(), then queryClient.clear(), then navigate("/signin")
// app/route-guards.tsx
export function RequireAuth(): JSX.Element;         // signedOut → <Navigate to="/signin" replace />; loading → full-page skeleton; else <Outlet />
export function RequireOnboarded(): JSX.Element;    // signedIn && !onboarded → /onboarding
export function RedirectIfSignedIn(): JSX.Element;  // signedIn → /dashboard or /onboarding
```

- `SessionProvider` uses `useQuery({ queryKey: ["me"], queryFn: () => api.me(), retry: false })`. `ApiClientError` with code `UNAUTHENTICATED` → `signedOut`; other errors → `signedOut` with a retry affordance left to screens. Until S-R0-025 adds `onboarded` to `MeResponse`, treat a missing field as `false`.
- Route tree: `/signin` under `RedirectIfSignedIn`; `/onboarding` under `RequireAuth`; `/dashboard`, `/plan`, `/tasks`, `/housing`, `/places`, `/concierge`, `/settings` under `RequireAuth` → `RequireOnboarded` (all render `PlaceholderScreen` for now); `/` redirects to `/dashboard`; `*` not found.
- Edge cases: session expires mid-use (next API call returns 401 → invalidate `["me"]`); slow `/me` (skeleton, not a flash of sign-in).

## 4. Steps
1. Implement the auth client, provider and guards; update the router.
2. Tests with a fake `api.me` → pass.
3. Manual: with `pnpm dev`, open `/dashboard` signed out → lands on `/signin`.
4. Commit: `feat(web): add session provider and route guards (S-R0-022)`.

## 5. Acceptance criteria
- AC1: Given `me()` rejects with `UNAUTHENTICATED`, when visiting `/dashboard`, then the app shows `/signin`.
- AC2: Given a signed-in user with `onboarded: false`, when visiting `/dashboard`, then the app shows `/onboarding`.
- AC3: Given a signed-in, onboarded user, when visiting `/signin`, then the app shows `/dashboard`.
- AC4 (negative): Given `me()` is pending, when visiting any guarded route, then neither sign-in nor the screen is shown (loading state only).

## 6. Tests to write
`route-guards.test.tsx`: the four criteria with `createMemoryRouter`.

## 7. Verification commands
```bash
pnpm --filter @slj/web test && pnpm lint && pnpm typecheck   # expected: pass
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR/.env.example updated if relevant
- [ ] Safety rules (spec §23) not violated

## 9. Stop conditions
- `better-auth/react` does not export `createAuthClient`: stop and report.

## 10. Rollback / undo note
`git revert`.

## 11. Out of scope
The sign-in screen itself (`S-R0-023`); app shell (`S-R0-028`); Bearer tokens for shells (R2).

## 12. Execution record

_Migrated from the old execution log on 2026-12-02. Entries written from now on follow the template in `docs/plan/EXECUTOR_PROMPT.md` (section G)._

- **Result:** DONE
- **When:** 2026-11-30T19:18Z · **Tier / size:** 2 / S · **Branch:** `claude/project-thread-j864y6`
- **Code commit:** `e48089d8af` — `feat(web): add session provider and route guards (S-R0-022)`
- **Size of change:** 11 files changed, 268 insertions(+), 12 deletions(-); main areas: `apps/web/src/app/`, `apps/web/src/lib/auth-client.ts`
- **What changed:**
  - `authClient` (`better-auth/react`), `SessionProvider` / `useSession` / `useSignOut` on `useQuery(["me"])`; a missing `onboarded` counts as `false`.
  - `RequireAuth`, `RequireOnboarded`, `RedirectIfSignedIn` with a full-page loading skeleton; route tree from the story with `PlaceholderScreen` everywhere, `/` → `/dashboard`.
  - A 401 from any other query or mutation invalidates `["me"]` (session expired mid-use).
- **Verification:**
  | Command | Result |
  |---|---|
  | `pnpm --filter @slj/web test` | 116 passed |
  | `pnpm typecheck`, `pnpm lint`, `pnpm depcruise`, `pnpm format:check`, `pnpm --filter @slj/web build` | pass |
- **Acceptance criteria:** AC1 PASS — "AC1: signed out, /dashboard shows /signin" · AC2 PASS — not onboarded (and field missing) goes to /onboarding · AC3 PASS — onboarded user on /signin goes to /dashboard · AC4 PASS — pending /me shows only the loading status on /dashboard, /onboarding, /settings
- **Deviations:** (1) `placeholder-screen.tsx` and `locales/en/common.json` gained the screen title keys and the loading text the new routes need. (2) The router test "renders the home placeholder at /" was removed: `/` now redirects to `/dashboard` (covered in `route-guards.test.tsx`). (3) pnpm wrote `^1.7.26`; set back to the story's `^1.7.23` (1.7.26 installed).
- **Follow-ups for the founder:** manual check (step 3) is covered by the AC1 test; a browser check of real sign-in waits for S-R0-023 and S-R0-011.

### History
- 2026-12-02 — record migrated from the old execution log
