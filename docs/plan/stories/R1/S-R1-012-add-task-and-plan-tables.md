# S-R1-012 — Add task and plan tables

**Status:** DONE · done · commit `6ea512ede2` · PR https://github.com/alpeshrpatel/student-life-journey/pull/20   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R1 |
| Epic | Plan and Tasks |
| Type | feature |
| Size | M (≤half day) |
| Priority | P0 |
| Depends on | S-R1-005, S-R1-013 |
| Blocks | S-R1-017, S-R1-018, S-R1-045 |
| Executor tier | Tier-2 — schema, migration and two repositories with ownership filters |
| Platforms | backend |
| Parallel-safe with | S-R1-001 to S-R1-004, S-R1-006 to S-R1-011, S-R1-033 |

## 1. Why
Tasks and plan versions need storage. These two tables carry the core loop.

## 2. Context pack
- Relevant docs: `docs/plan/06_DATA_AND_AUTH.md` §2 (`plan`, `task` — copy the Drizzle code exactly), §6 (repository rules 1–8), §7 (indexes).
- **Files to read first:** `apps/api/src/infra/db/schema/relocation.ts`, `apps/api/src/infra/db/repositories/relocation-repository.ts`, `apps/api/src/infra/db/unit-of-work.ts`, `apps/api/test/helpers/db.ts`.
- **Files to create:** `apps/api/src/infra/db/schema/planning.ts`, `apps/api/migrations/NNNN_task_and_plan.sql` (generated), `apps/api/src/modules/planning/ports.ts`, `apps/api/src/infra/db/repositories/task-repository.ts`, `apps/api/src/infra/db/repositories/plan-repository.ts`, `apps/api/test/task-repository.test.ts`.
- **Files to modify:** `apps/api/src/infra/db/schema/index.ts`, `apps/api/src/composition/container.ts` (add `taskRepo`, `planRepo`), `apps/api/test/helpers/db.ts` (add `aTask(overrides)` and `aPlan(overrides)` builders).
- **Files you must NOT touch:** existing migration files.
- Env vars: none.

## 3. Design notes
- Ports (exact):

```ts
// modules/planning/ports.ts
export interface TaskRepository {
  listByUser(userId: string, filter?: { status?: TaskStatus }): Promise<Task[]>;   // ordered by sortOrder, then createdAt
  findById(userId: string, taskId: string): Promise<Task | null>;
  insertMany(uow: UnitOfWork, tasks: NewTask[]): void;                             // chunked: ≤ 100 bound parameters per statement (5 rows of 17 columns)
  update(uow: UnitOfWork, userId: string, taskId: string, patch: Partial<Pick<Task, "title" | "reason" | "priority" | "phase" | "dayIndex" | "category" | "estimateMinutes" | "dueDate" | "sortOrder">>, now: number): void;
  setStatus(uow: UnitOfWork, userId: string, taskId: string, status: TaskStatus, now: number): void; // completedAt = now when DONE, null otherwise
  dismissMany(uow: UnitOfWork, userId: string, taskIds: string[], now: number): void;
  deleteUserTask(uow: UnitOfWork, userId: string, taskId: string): void;           // WHERE source = 'USER'
}
export interface PlanRecord { id: string; userId: string; version: number; summary: string; generatedBy: string; trigger: PlanTrigger; contextHash: string; createdAt: number }
export type PlanTrigger = "onboarding" | "manual" | "arrival_date_changed" | "housing_status_changed" | "profile_changed" | "enhancement";
export interface PlanRepository {
  latest(userId: string): Promise<PlanRecord | null>;
  insert(uow: UnitOfWork, plan: PlanRecord): void;
  pruneOld(uow: UnitOfWork, userId: string, keep: number): void;                   // deletes versions <= (max − keep)
}
```

- Every statement filters by `user_id`. `setStatus` and `update` put ownership in the `WHERE` clause; callers check the affected-row count from `commit()` and throw `NotFoundError` on 0.
- Add `CHECK` constraints by hand to the generated SQL for `priority`, `phase`, `category`, `status`, `source` and `day_index BETWEEN 1 AND 7` (see `06` §3 last paragraph).
- Generate: `pnpm --filter @slj/api db:generate -- --name task_and_plan`.
- Edge cases: inserting 60 tasks produces 12 statements in one batch; `(user_id, template_key)` uniqueness with `NULL` keys (user tasks) allows many rows.

## 4. Steps
1. Add the schema file exactly as in `06` §2; export it from `schema/index.ts`.
2. Generate the migration; add the `CHECK` constraints; `pnpm --filter @slj/api db:migrate:local` → applies.
3. Implement both repositories; wire them in the container; add the builders.
4. Tests → `pnpm --filter @slj/api test` passes.
5. Commit: `feat(api): add task and plan tables (S-R1-012)`.

## 5. Acceptance criteria
- AC1: Given 60 new tasks, when inserted through one unit of work, then all 60 exist and the commit used one database call.
- AC2: Given user A's task, when user B calls `findById`, then the result is `null`; when B calls `setStatus` and commits, then zero rows change.
- AC3: Given a DONE status, then `completedAt` is set; given OPEN again, then it is `null`.
- AC4 (negative): Given two tasks with the same `(userId, templateKey)`, when inserted, then the commit rejects and neither row exists.
- AC5 (negative): Given `deleteUserTask` on a BASELINE task, then zero rows are deleted.

## 6. Tests to write
`apps/api/test/task-repository.test.ts`: AC1–AC5; "listByUser filters by status and orders by sortOrder"; "pruneOld keeps the newest N versions".

## 7. Verification commands
```bash
pnpm --filter @slj/api db:migrate:local   # expected: migration applied
pnpm --filter @slj/api test               # expected: pass
pnpm typecheck && pnpm lint               # expected: exit 0
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR/.env.example updated if relevant
- [ ] Safety rules (spec §23) not violated

## 9. Stop conditions
- drizzle-kit wants to alter or drop an existing table: stop; the schema file differs from an earlier migration.
- A statement needs more than 100 bound parameters: reduce the chunk size; never raise the limit.

## 10. Rollback / undo note
Before deploy: `git revert` and delete the local D1 state (`rm -rf apps/api/.wrangler/state`). After deploy: forward-only — add a new migration; do not edit this one.

## 11. Out of scope
Services and routes (`S-R1-017` to `S-R1-019`).

## 12. Execution record

_Migrated from the old execution log on 2026-12-02. Entries written from now on follow the template in `docs/plan/EXECUTOR_PROMPT.md` (section G)._

- **Result:** DONE
- **When:** 2026-12-01T13:45Z · **Tier / size:** Tier-2 / M · **Branch:** `claude/project-thread-alhquk-plan`
- **Code commit:** `6ea512ede2` — `feat(api): add task and plan tables (S-R1-012)`
- **Size of change:**  14 files changed, 1394 insertions(+), 15 deletions(-)
- **Notes:** Schema copied from 06 §2; migration `0002_task_and_plan.sql` generated, with CHECK constraints added by hand for trigger, priority, phase, category, status, source and `day_index BETWEEN 1 AND 7`. `TaskRepository` (inserts chunked 5 rows per statement, ownership in every WHERE, `deleteUserTask` limited to source USER) and `PlanRepository` (`pruneOld` via a max-version subquery) wired into the container; `aTask`/`aPlan` builders added.
- **Tests:** `apps/api/test/task-repository.test.ts` — 11 tests: AC1 (60 tasks, 12 statements, 1 DB call), AC2, AC3, AC4, AC5, null templateKeys allowed, listByUser filter/order, update and dismissMany, day_index CHECK, PlanRepository latest and pruneOld. API suite 19 files pass; typecheck, lint, depcruise, format clean.
- **Deviation:** the story's port sketch (and 06 §6) has `modules/planning/ports.ts` import `UnitOfWork` from `infra/db`, which the `modules-are-pure` depcruise rule forbids. The Drizzle-free port (`size`, `commit`, plus `changesOf`) now lives in `apps/api/src/shared/unit-of-work.ts`; `infra/db/unit-of-work.ts` re-exports it and adds `DbUnitOfWork` (with `add`) and `asDbUnitOfWork`, which repositories use to reach the batch.
- **Plan issue:** 06 §6 sketch places the UnitOfWork port in infra; suggest moving it to `shared/` in the doc.

### History
- 2026-12-02 — record migrated from the old execution log
