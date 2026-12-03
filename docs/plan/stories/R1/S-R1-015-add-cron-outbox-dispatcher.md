# S-R1-015 — Add cron outbox dispatcher

**Status:** DONE* · done* · commit `c7c962dc97` · PR https://github.com/alpeshrpatel/student-life-journey/pull/27   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R1 |
| Epic | Platform Runtime |
| Type | infra |
| Size | S (≤2 h) |
| Priority | P0 |
| Depends on | S-R1-014 |
| Blocks | S-R1-059, S-R2-021 |
| Executor tier | Tier-2 — Worker scheduled handler and configuration |
| Platforms | backend |
| Parallel-safe with | S-R1-016 to S-R1-032 |

## 1. Why
`waitUntil` covers the happy path. A cron trigger is the safety net that retries failed events and runs daily maintenance (ADR-0017).

## 2. Context pack
- Relevant docs: `docs/plan/adr/ADR-0017-background-jobs-and-events.md` (cron schedules); `docs/plan/03_ARCHITECTURE.md` §12 (idempotency key expiry).
- **Files to read first:** `apps/api/src/index.ts`, `apps/api/src/modules/events/outbox-dispatcher.ts`, `apps/api/wrangler.jsonc`.
- **Files to create:** `apps/api/src/cron/scheduled.ts`, `apps/api/test/scheduled.test.ts`.
- **Files to modify:** `apps/api/src/index.ts` (export `scheduled`), `apps/api/wrangler.jsonc` (`"triggers": { "crons": ["* * * * *", "0 3 * * *"] }` at top level and in `env.preview` and `env.production`), `apps/api/src/infra/db/repositories/outbox-repository.ts` (two maintenance methods).
- **Files you must NOT touch:** handler files.
- Env vars: none.

## 3. Design notes
- Signature (exact): `export async function handleScheduled(controller: ScheduledController, rawEnv: Env, ctx: ExecutionContext): Promise<void>`; `index.ts` exports `{ fetch, scheduled: handleScheduled }` (keep the Sentry wrapper from S-R0-040 around the whole object).
- Behaviour by `controller.cron`:
  - `"* * * * *"`: build a container; `outbox.releaseStuck(now − 10 min)` (rows in `PROCESSING` older than 10 minutes → `PENDING`); then `dispatcher.drain(10)`.
  - `"0 3 * * *"`: `runDailyMaintenance(container)` — delete `outbox_event` rows with status `DONE` older than 7 days. Export `runDailyMaintenance` and keep it as a list of small steps; later stories append to it (S-R1-016 idempotency keys, S-R1-023 old counters, S-R1-041 old `ai_call` rows, S-R2-021 retention purge).
- Each run logs one line: `{ msg: "cron", cron, processed, durationMs }`.
- Budget: one cron run must stay within 50 database calls (free-plan limit per invocation); `drain(10)` uses at most 1 + 2 × 10.
- Local testing: `wrangler dev --test-scheduled` then `curl "http://localhost:8787/__scheduled?cron=*+*+*+*+*"`.
- Edge cases: an unknown cron string logs a warning and returns; an exception is logged and re-thrown so that Cloudflare records the failure.

## 4. Steps
1. Implement `handleScheduled` and `runDailyMaintenance`; add the repository methods.
2. Add triggers to `wrangler.jsonc`; run `pnpm --filter @slj/api exec wrangler types`.
3. Tests call `handleScheduled` directly with a fake controller.
4. Commit: `feat(api): add cron outbox dispatcher (S-R1-015)`.

## 5. Acceptance criteria
- AC1: Given a pending event and no request traffic, when the minute cron runs, then the event's handler runs and the row is `DONE`.
- AC2: Given a row stuck in `PROCESSING` for 11 minutes, when the minute cron runs, then it is processed.
- AC3: Given `DONE` rows 8 days old and 1 day old, when the daily cron runs, then only the old row is deleted.
- AC4 (negative): Given a `PROCESSING` row 2 minutes old, when the minute cron runs, then it is left alone.

## 6. Tests to write
`apps/api/test/scheduled.test.ts`: AC1–AC4 with a fixed clock.

## 7. Verification commands
```bash
pnpm --filter @slj/api test                                   # expected: pass
pnpm --filter @slj/api exec wrangler deploy --dry-run --env preview   # expected: output lists both cron triggers
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR/.env.example updated if relevant
- [ ] Safety rules (spec §23) not violated

## 9. Stop conditions
- The account already uses its five free cron triggers (claim in `00_PROGRESS_LOG.md` §3.1): stop and report.
- The dry run rejects `triggers` inside `env.*`: follow the Wrangler error text and report the change.

## 10. Rollback / undo note
`git revert` and redeploy; events then rely on `waitUntil` only.

## 11. Out of scope
Reminder scheduling (`S-R2-036`); backups (`S-R2-025`).

## 12. Execution record

_Migrated from the old execution log on 2026-12-02. Entries written from now on follow the template in `docs/plan/EXECUTOR_PROMPT.md` (section G)._

- **Result:** DONE*
- **When:** 2026-12-01T23:41Z · **Tier / size:** 2 / S · **Branch:** `exec/batch-09-r1`
- **Code commit:** `c7c962dc97` — `feat(api): add cron outbox dispatcher (S-R1-015)`
- **Size of change:** 9 files changed, 240 insertions(+), 12 deletions(-); main areas: `apps/api/src/cron/`, `apps/api/src/infra/db/repositories/outbox-repository.ts`, `apps/api/wrangler.jsonc`
- **What changed:**
  - `handleScheduled` exported from the Worker (inside the Sentry wrapper): the minute cron releases stuck `PROCESSING` rows (older than 10 min) and drains 10 events; the 03:00 cron runs `runDailyMaintenance` (deletes `DONE` outbox rows older than 7 days)
  - `OutboxRepository` gained `releaseStuck` and `deleteDoneBefore`; `claim` now takes `now` and records it in `processed_at` so stuck rows can be told from fresh ones; `retryAt` clears it
  - `triggers.crons` added at top level and in `env.production` (there is no `env.preview` since ADR-0028); `outbox` added to the container; Worker types regenerated
- **Verification:**
  | Command | Result |
  |---|---|
  | `pnpm typecheck` / `pnpm lint` / `pnpm depcruise` | pass |
  | `pnpm test` | pass (api 181, web 268, domain 124, contracts 7, api-client 15) |
  | `wrangler deploy --dry-run --env production` | passes, but this Wrangler version does not print cron triggers |
- **Acceptance criteria:** AC1 PASS — `scheduled.test.ts` "minute cron processes a pending event" · AC2 PASS — stuck-for-11-minutes test · AC3 PASS — daily cron deletes only the 8-day-old row · AC4 PASS — 2-minute-old `PROCESSING` row untouched · dry-run "lists both cron triggers" NOT RUNNABLE LOCALLY — output does not show triggers; the live cron firing needs a deploy
- **Deviations:** (1) Log lines use `event: "cron"` instead of `msg: "cron"` because `LogFields` requires `event`. (2) `claim(id, now)` signature and `processed_at` set on claim, because the table has no other claim timestamp (no migration needed). (3) Tests use real-time-relative rows rather than a fixed clock, as `handleScheduled`'s signature takes no clock.
- **Follow-ups for the founder:** after the next deploy, confirm both triggers under Workers → slj-production → Settings → Triggers

### History
- 2026-12-02 — record migrated from the old execution log
- 2026-12-02 — PR merged; story is done
