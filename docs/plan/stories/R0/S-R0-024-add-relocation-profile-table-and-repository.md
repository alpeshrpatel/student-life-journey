# S-R0-024 — Add relocation profile table and repository

**Status:** DONE · done · commit `318bc24327` · PR https://github.com/alpeshrpatel/student-life-journey/pull/2   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R0 |
| Epic | Onboarding |
| Type | feature |
| Size | M (≤half day) |
| Priority | P0 |
| Depends on | S-R0-012 |
| Blocks | S-R0-025 |
| Executor tier | Tier-2 — first application table, migration and repository |
| Platforms | backend |
| Parallel-safe with | S-R0-016 to S-R0-023 |

## 1. Why
The relocation profile is the input to everything the product computes. This is the first application table and sets the repository pattern for all others.

## 2. Context pack
- Relevant docs: `docs/plan/06_DATA_AND_AUTH.md` §2 (exact `relocationProfile` schema), §6 (repository rules); `docs/plan/adr/ADR-0003-data-model-and-database-per-environment.md` (portable subset).
- **Files to read first:** `apps/api/src/infra/db/schema/auth.ts` (to reference `user.id`), `apps/api/src/infra/db/client.ts`, `apps/api/test/helpers/db.ts`; `legacy/prototype/prisma/schema.prisma` (models `RelocationProfile`, `HousingProfile`, merged here).
- **Files to create:** `apps/api/src/infra/db/schema/relocation.ts`, `apps/api/migrations/0001_relocation_profile.sql` (generated), `apps/api/src/modules/relocation/ports.ts`, `apps/api/src/infra/db/repositories/relocation-repository.ts`, `apps/api/test/relocation-repository.test.ts`.
- **Files to modify:** `apps/api/src/infra/db/schema/index.ts`, `apps/api/src/composition/container.ts` (add `relocationRepo`), `apps/api/test/helpers/db.ts` (add `aUser()` and `aRelocationProfile()` builders).
- **Files you must NOT touch:** `apps/api/src/infra/db/schema/auth.ts`, `apps/api/migrations/0000_auth.sql`.
- Env vars: none.

## 3. Design notes
- Pattern: Repository.
- Schema: paste the `relocationProfile` table from `06_DATA_AND_AUTH.md` §2 exactly.
- Public interface (exact):

```ts
// modules/relocation/ports.ts
export interface RelocationProfile {
  userId: string;
  origin: string; destination: string;
  destinationCountryCode: string | null; destinationLat: number | null; destinationLng: number | null; destinationTz: string | null;
  arrivalDate: IsoDate; arrivalTime: string | null;
  monthlyBudgetMinor: number | null;
  housingStatus: HousingStatus; housingBudgetMinor: number | null;
  transportPrefs: TransportPref[];
  homeLabel: string | null; homeLat: number | null; homeLng: number | null;
  onboardingCompletedAt: number | null;
  createdAt: number; updatedAt: number;
}
export type RelocationProfileInput = Omit<RelocationProfile, "userId" | "createdAt" | "updatedAt">;
export interface RelocationRepository {
  findByUser(userId: string): Promise<RelocationProfile | null>;
  upsert(userId: string, input: RelocationProfileInput, now: number): Promise<RelocationProfile>;
}
// infra/db/repositories/relocation-repository.ts
export class DrizzleRelocationRepository implements RelocationRepository { constructor(db: Db) }
```

- `upsert` uses `insert(...).values(...).onConflictDoUpdate({ target: relocationProfile.userId, set: { …, updatedAt: now } })` — one statement, no read-then-write. `createdAt` is preserved on update.
- Timestamps are numbers (epoch ms) in the domain type; convert at the repository boundary.
- Edge cases: `transportPrefs` round-trips as an array; all nullable columns accept `null`; deleting the user removes the profile (cascade).

## 4. Steps
1. Add the schema file and export; `pnpm --filter @slj/api db:generate -- --name relocation_profile` → one `CREATE TABLE` in `0001_relocation_profile.sql`.
2. Implement the port and repository; add to the container.
3. Add builders to `test/helpers/db.ts` (`aUser()` inserts a `user` row directly and returns its id).
4. Tests → pass; `pnpm --filter @slj/api db:migrate:local` applies the migration.
5. Commit: `feat(api): add relocation profile table and repository (S-R0-024)`.

## 5. Acceptance criteria
- AC1: Given a user with no profile, when `findByUser` is called, then it returns `null`.
- AC2: Given an upsert followed by a second upsert with a new destination, when read back, then one row exists, the destination is the new one, `createdAt` is unchanged and `updatedAt` is the second `now`.
- AC3: Given `transportPrefs: ["PUBLIC_TRANSIT","RIDESHARE"]`, when read back, then the same array is returned.
- AC4 (negative): Given a `userId` that does not exist in `user`, when upserting, then it rejects (foreign key).
- AC5: Given a deleted user, when `findByUser` is called, then it returns `null`.

## 6. Tests to write
`apps/api/test/relocation-repository.test.ts`: the five criteria.

## 7. Verification commands
```bash
pnpm --filter @slj/api test && pnpm typecheck && pnpm lint && pnpm depcruise 2>/dev/null || true   # expected: tests, types, lint pass (depcruise exists from S-R0-032)
grep -c "CREATE TABLE" apps/api/migrations/0001_relocation_profile.sql                             # expected: 1
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR/.env.example updated if relevant
- [ ] Safety rules (spec §23) not violated

## 9. Stop conditions
- drizzle-kit wants to alter the auth tables in the new migration: stop; the auth schema drifted — report the diff.

## 10. Rollback / undo note
Add a follow-up migration dropping the table (forward-only rule); locally delete `apps/api/.wrangler/`.

## 11. Out of scope
The service and endpoint (`S-R0-025`); geocoding fields being filled (`S-R1-027`); `profile` table (`S-R1-022`).

## 12. Execution record

_Migrated from the old execution log on 2026-12-02. Entries written from now on follow the template in `docs/plan/EXECUTOR_PROMPT.md` (section G)._

- **Result:** DONE
- **When:** 2026-11-20T21:58Z · **Tier / size:** 2 / M · **Branch:** `exec/batch-01-r0`
- **Code commit:** `318bc24327` — `feat(api): add relocation profile table and repository (S-R0-024)`
- **Size of change:** 10 files changed, 849 insertions(+), 2 deletions(-)
- **What changed:**
  - `relocation_profile` table (`schema/relocation.ts`, pasted from `06_DATA_AND_AUTH.md` §2) and generated migration `0001_relocation_profile.sql` (one `CREATE TABLE`, FK cascade to `user`); auth schema and `0000_auth.sql` untouched.
  - `modules/relocation/ports.ts` (`RelocationProfile`, `RelocationProfileInput`, `RelocationRepository`) and `DrizzleRelocationRepository` (`findByUser`, single-statement `upsert` with `onConflictDoUpdate ... returning`, `createdAt` kept on update; epoch-ms numbers at the boundary).
  - `relocationRepo` added to the container; test builders `aUser()` and `aRelocationProfile()`.
- **Verification:**
  | Command | Result |
  |---|---|
  | `pnpm test` | domain 18, contracts 7, api-client 12, web 107, api 56 passed |
  | `pnpm typecheck / lint / format:check / build` | exit 0 |
  | `grep -c "CREATE TABLE" apps/api/migrations/0001_relocation_profile.sql` | 1 |
  | `pnpm --filter @slj/api db:migrate:local` | `0001_relocation_profile.sql` applied |
  | `secret scan on staged diff` | clean |
- **Acceptance criteria:** AC1 PASS — `findByUser` returns null · AC2 PASS — one row, new destination, `createdAt` 1000 unchanged, `updatedAt` 5000 · AC3 PASS — prefs round-trip · AC4 PASS — upsert for a missing user rejects (FK) · AC5 PASS — null after deleting the user
- **Deviations:** `pnpm depcruise` does not exist yet (S-R0-032), so it was not run. The repository test also asserts that `upsert` costs exactly one database call. drizzle-kit did not touch the auth tables (stop condition not triggered).
- **Follow-ups for the founder:** none

### History
- 2026-12-02 — record migrated from the old execution log
