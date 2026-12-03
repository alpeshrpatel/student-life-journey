# S-R0-009 — Add structured request logging

**Status:** DONE · done · commit `1519f77ad4` · PR https://github.com/alpeshrpatel/student-life-journey/pull/2   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R0 |
| Epic | Observability |
| Type | feature |
| Size | XS (<30 min) |
| Priority | P1 |
| Depends on | S-R0-008 |
| Blocks | — |
| Executor tier | Tier-1 — one small utility and one middleware |
| Platforms | backend |
| Parallel-safe with | S-R0-010, S-R0-016 |

## 1. Why
One JSON line per request is the only metrics source at rung 0. It must never contain personal data.

## 2. Context pack
- Relevant docs: `docs/plan/04_REPO_STRUCTURE_AND_CONVENTIONS.md` §6 (logging rules); `docs/plan/09_TEST_QA_OBSERVABILITY.md` §7.1 (line shape).
- **Files to read first:** `apps/api/src/app.ts`, `apps/api/src/http/middleware/request-id.ts`.
- **Files to create:** `apps/api/src/shared/logger.ts`, `apps/api/src/http/middleware/request-logger.ts`, `apps/api/test/logger.test.ts`.
- **Files to modify:** `apps/api/src/app.ts` (install after `requestId`).
- **Files you must NOT touch:** everything else.
- Env vars: `ENVIRONMENT` (debug lines only in `dev`).

## 3. Design notes
- Public interface (exact):

```ts
// shared/logger.ts
export type LogLevel = "debug" | "info" | "warn" | "error";
export interface LogFields { event: string; requestId?: string; [key: string]: string | number | boolean | null | undefined }
export interface Logger { log(level: LogLevel, fields: LogFields): void }
export function createLogger(sink: (line: string) => void, minLevel: LogLevel): Logger;
export const consoleLogger: Logger;   // the only place console.* is allowed
// http/middleware/request-logger.ts
export const requestLogger: MiddlewareHandler<AppBindings>;
```

- Line for a request: `{ level: "info", event: "request", requestId, method, route, status, durationMs }` where `route` is the matched route pattern (`c.req.routePath`), not the raw URL. Level is `error` for status ≥ 500, `warn` for 429, otherwise `info`.
- Forbidden fields: `body`, `email`, `name`, `token`, `authorization`, `cookie`, `message`, `prompt`. `createLogger` drops any key in this list and adds `"redacted": true`.
- Edge cases: handler throws (line is still written with the final status); query strings are never logged.

## 4. Steps
1. Implement `logger.ts` with the deny-list → unit test passes.
2. Implement and install the middleware → `pnpm --filter @slj/api dev`, call `/api/v1/health`, see one JSON line.
3. Commit: `feat(api): add structured request logging (S-R0-009)`.

## 5. Acceptance criteria
- AC1: Given a request to `/api/v1/health`, when it completes, then exactly one line with `event: "request"`, `status: 200` and a numeric `durationMs` is written.
- AC2: Given `logger.log("info", { event: "x", email: "a@b.c" })`, when written, then the line has no `email` key and has `redacted: true`.
- AC3 (negative): Given a 500 response, when logged, then `level` is `error`.

## 6. Tests to write
`apps/api/test/logger.test.ts`: deny-list; level threshold; request line fields (using a capturing sink).

## 7. Verification commands
```bash
pnpm --filter @slj/api test && pnpm lint   # expected: pass; no-console passes because only logger.ts uses console
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR/.env.example updated if relevant
- [ ] Safety rules (spec §23) not violated

## 9. Stop conditions
- `c.req.routePath` is unavailable in the installed Hono: stop and report; do not log the raw path.

## 10. Rollback / undo note
`git revert`.

## 11. Out of scope
`dbCalls` and `userRef` fields (added by S-R0-010 and S-R1-084); log shipping.

## 12. Execution record

_Migrated from the old execution log on 2026-12-02. Entries written from now on follow the template in `docs/plan/EXECUTOR_PROMPT.md` (section G)._

- **Result:** DONE
- **When:** 2026-11-20T21:42Z · **Tier / size:** 1 / S · **Branch:** `exec/batch-01-r0`
- **Code commit:** `1519f77ad4` — `feat(api): add structured request logging (S-R0-009)`
- **Size of change:** 4 files changed, 193 insertions(+), 1 deletion(-)
- **What changed:**
  - `apps/api/src/shared/logger.ts`: `createLogger` with level threshold and the forbidden-field deny-list (adds `redacted: true`), `consoleLogger`, `createConsoleLogger`; the only file that uses `console`.
  - `apps/api/src/http/middleware/request-logger.ts`: one JSON line per request with `route` as the matched pattern, `status`, `durationMs`; level `error` for 5xx, `warn` for 429, else `info`; query strings never logged.
  - `buildApp(logger?)` installs the logger after `requestId`.
- **Verification:**
  | Command | Result |
  |---|---|
  | `pnpm test` | domain 18, contracts 7, api 29 passed |
  | `pnpm typecheck / lint / format:check` | exit 0 (no-console only allowed in logger.ts) |
  | `wrangler dev + GET /api/v1/health?token=abc` | one JSON line per request, route `/api/v1/health`, no query string |
  | `secret scan on staged diff` | clean |
- **Acceptance criteria:** AC1 PASS — test and dev log show one `event: request` line with status 200 and numeric `durationMs` · AC2 PASS — `email` dropped, `redacted: true` · AC3 PASS — 500 logged at level `error`
- **Deviations:** `buildApp` takes an optional `logger` argument (default `consoleLogger`) so tests can capture lines; `requestLogger` is also exported as the default-wired middleware per the story. `durationMs` is 0 in the Workers runtime for fast requests (its clock only advances on I/O).
- **Follow-ups for the founder:** none

### History
- 2026-12-02 — record migrated from the old execution log
