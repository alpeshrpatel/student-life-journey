# S-R0-015 — Add test-only session endpoint

**Status:** DONE · done · commit `388a9b2b20` · PR https://github.com/alpeshrpatel/student-life-journey/pull/4   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R0 |
| Epic | Identity |
| Type | test |
| Size | S (≤2 h) |
| Priority | P0 |
| Depends on | S-R0-014 |
| Blocks | S-R0-034 |
| Executor tier | Tier-2 — small route with strict production guards |
| Platforms | backend |
| Parallel-safe with | S-R0-016 to S-R0-020 |

## 1. Why
Integration and end-to-end tests cannot click through Google. They need a way to obtain a real session that can never exist in production (threat TH-08).

## 2. Context pack
- Relevant docs: `docs/plan/adr/ADR-0022-testing-stack.md` rule 4; `docs/plan/06_DATA_AND_AUTH.md` §14 (TH-08).
- **Files to read first:** `apps/api/src/infra/auth/auth.ts` (email and password enabled only in dev/test), `apps/api/src/config/env.ts`, `apps/api/src/app.ts`.
- **Files to create:** `apps/api/src/http/routes/test-support.ts`, `apps/api/test/helpers/auth.ts`, `apps/api/test/test-support.test.ts`.
- **Files to modify:** `apps/api/src/app.ts` (register only when allowed), `apps/api/wrangler.jsonc` (dev var `TEST_SUPPORT_TOKEN: "local-test-token"`), `apps/api/.dev.vars.example`.
- **Files you must NOT touch:** `apps/api/src/infra/auth/auth.ts`.
- Env vars: `TEST_SUPPORT_TOKEN`, `ENVIRONMENT`.

## 3. Design notes
- Public interface:

```ts
// http/routes/test-support.ts
export function registerTestSupportRoutes(app: OpenAPIHono<AppBindings>): void;
// POST /api/test/session   header x-test-support-token   body { email: string, name?: string }
// test/helpers/auth.ts
export async function signInAs(email: string, name?: string): Promise<{ cookie: string; userId: string }>;
export function authed(cookie: string, init?: RequestInit): RequestInit;   // adds the Cookie header
```

- Behaviour: `buildApp()` calls `registerTestSupportRoutes` only when `ENVIRONMENT` is `dev` or `test` (checked per request from the container; in other environments the path falls through to the 404 handler). The handler compares the header with `TEST_SUPPORT_TOKEN` (constant-time), then calls `auth.api.signUpEmail({ body: { email, name: name ?? "Test User", password }, asResponse: true })`; if the user exists it calls `auth.api.signInEmail` instead. `password` is `"pw-" + TEST_SUPPORT_TOKEN`. The library's `Set-Cookie` headers are returned unchanged with body `{ userId }`.
- Edge cases: missing or wrong token → 403 `FORBIDDEN`; invalid email → 422; `preview` and `production` → 404.

## 4. Steps
1. Implement the route and conditional registration.
2. Implement `signInAs` using `exports.default.fetch("http://example.com/api/test/session", …)` and returning the `set-cookie` value.
3. Tests → pass.
4. Commit: `test(api): add test-only session endpoint (S-R0-015)`.

## 5. Acceptance criteria
- AC1: Given `ENVIRONMENT=test` and the right token, when posting `{ "email": "a@example.com" }`, then the response sets a session cookie and `GET /api/v1/me` with that cookie returns that email.
- AC2: Given the same email twice, when posting again, then it signs in (no duplicate user).
- AC3 (negative): Given a wrong token, when posting, then the status is 403.
- AC4 (negative): Given an app built with `ENVIRONMENT=production`, when posting, then the status is 404.

## 6. Tests to write
`apps/api/test/test-support.test.ts`: the four criteria.

## 7. Verification commands
```bash
pnpm --filter @slj/api test && pnpm lint   # expected: pass
curl -s -o /dev/null -w '%{http_code}\n' -X POST localhost:8787/api/test/session   # expected: 403 in dev
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR/.env.example updated if relevant
- [ ] Safety rules (spec §23) not violated

## 9. Stop conditions
- The route can be reached with `ENVIRONMENT=preview` or `production` in any test: stop; do not merge.

## 10. Rollback / undo note
`git revert`.

## 11. Out of scope
Demo data seeding (`S-R1-092`); Playwright helpers (`S-R0-034`).

## 12. Execution record

_Migrated from the old execution log on 2026-12-02. Entries written from now on follow the template in `docs/plan/EXECUTOR_PROMPT.md` (section G)._

- **Result:** DONE
- **When:** 2026-11-30T19:15Z · **Tier / size:** 2 / S · **Branch:** `claude/project-thread-j864y6`
- **Code commit:** `388a9b2b20` — `test(api): add test-only session endpoint (S-R0-015)`
- **Size of change:** 8 files changed, 193 insertions(+), 3 deletions(-); main areas: `apps/api/src/http/routes/test-support.ts`, `apps/api/test/helpers/auth.ts`
- **What changed:**
  - `POST /api/test/session` (hidden from OpenAPI): 404 unless `ENVIRONMENT` is `dev`/`test` (checked per request), 403 without the right `x-test-support-token` (constant-time compare), 422 for a bad email; signs up through Better Auth or signs in when the user exists, and returns the library's `Set-Cookie` with `{ userId }`.
  - `signInAs()` and `authed()` test helpers.
  - `wrangler.jsonc` dev var `TEST_SUPPORT_TOKEN: "local-test-token"`; `.dev.vars.example` note.
- **Verification:**
  | Command | Result |
  |---|---|
  | `pnpm --filter @slj/api test` | 75 passed |
  | `pnpm typecheck`, `pnpm lint`, `pnpm depcruise`, `pnpm format:check` | pass |
  | `curl -X POST localhost:8787/api/test/session` (wrangler dev) | 403 |
- **Acceptance criteria:** AC1 PASS — "AC1: sets a session cookie that /me accepts" · AC2 PASS — same email twice gives one user row · AC3 PASS — wrong and missing token give 403 · AC4 PASS — `production` and `preview` give 404
- **Deviations:** (1) the user-exists check is "sign up; on 422 sign in" rather than a table lookup, because routes may not import `infra/db` (`http-uses-container` boundary rule). (2) `apps/api/test/db.test.ts` production env now sets `TEST_SUPPORT_TOKEN: ""`, because the new dev var would otherwise make that hosted env invalid. (3) `worker-configuration.d.ts` regenerated by `wrangler types` for the new var.
- **Follow-ups for the founder:** S-R0-037 must make sure `TEST_SUPPORT_TOKEN` is not inherited by the preview and production environments (`parseEnv` already refuses to start if it is).

### History
- 2026-12-02 — record migrated from the old execution log
