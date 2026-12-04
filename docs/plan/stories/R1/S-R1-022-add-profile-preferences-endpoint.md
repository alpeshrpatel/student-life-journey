# S-R1-022 — Add profile preferences endpoint

**Status:** DONE · in review · commit `29b36a368a` · PR https://github.com/alpeshrpatel/student-life-journey/pull/33   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R1 |
| Epic | Onboarding |
| Type | feature |
| Size | S (≤2 h) |
| Priority | P0 |
| Depends on | S-R1-013 |
| Blocks | S-R1-032, S-R1-081 |
| Executor tier | Tier-2 — new table, defaults and one route |
| Platforms | backend |
| Parallel-safe with | S-R1-014 to S-R1-021, S-R1-023 to S-R1-031, S-R1-033 to S-R1-049 |

## 1. Why
Movers come from different countries: currency, units and language must be per-user settings, not constants (the prototype hard-coded USD, defect D-09).

## 2. Context pack
- Relevant docs: `docs/plan/06_DATA_AND_AUTH.md` §2 (`profile` table — copy exactly); `docs/plan/adr/ADR-0025-internationalisation.md`.
- **Files to read first:** `packages/contracts/src/me.ts`, `apps/api/src/http/routes/me.ts`, `apps/api/src/infra/db/repositories/relocation-repository.ts`.
- **Files to create:** `apps/api/src/infra/db/schema/profile.ts`, `apps/api/migrations/NNNN_profile.sql`, `apps/api/src/modules/identity/ports.ts`, `apps/api/src/modules/identity/profile-service.ts`, `apps/api/src/infra/db/repositories/profile-repository.ts`, `apps/api/test/me-profile.test.ts`.
- **Files to modify:** `packages/contracts/src/me.ts`, `apps/api/src/http/routes/me.ts` (add `PATCH`, extend `GET`), `apps/api/src/infra/db/schema/index.ts`, `apps/api/src/composition/container.ts`, `apps/api/src/modules/planning/user-context-service.ts` (read `locale` and `currency` from the profile, if the file exists), `apps/api/src/modules/relocation/onboarding-service.ts` and `apps/api/src/http/routes/relocation.ts` (`currency` in responses comes from the profile), `packages/api-client/src/client.ts` (method `updateMe`).
- **Files you must NOT touch:** `apps/api/src/infra/db/schema/auth.ts`.
- Env vars: none.

## 3. Design notes
- Contract (exact):

```ts
export const ProfileSchema = z.object({
  displayName: z.string().nullable(),
  locale: z.enum(["en", "es", "zh-Hans"]),
  currency: z.string().regex(/^[A-Z]{3}$/),
  units: z.enum(["metric", "imperial"]),
  analyticsConsent: z.enum(["unset", "granted", "denied"]),
});
export const MeResponseSchema = z.object({ user: …unchanged…, onboarded: z.boolean(), profile: ProfileSchema });
export const UpdateMeRequestSchema = ProfileSchema.extend({ displayName: z.string().trim().min(1).max(60).nullable() })
  .partial().refine((v) => Object.keys(v).length > 0, { message: "Nothing to change" });
```

- Defaults when no row exists (returned by `ProfileRepository.get(userId)` without writing): `displayName` null, `locale "en"`, `currency "USD"`, `units "metric"`, `analyticsConsent "unset"`, `ageConfirmedAt` null.
- `PATCH /api/v1/me` → upsert (`INSERT … ON CONFLICT(user_id) DO UPDATE`) of the merged profile; returns `MeResponseSchema`.
- Port: `ProfileRepository { get(userId): Promise<Profile>; stageUpsert(uow, profile): void }`. `GET /me` reads the session and the profile in the same request (≤ 3 database calls including the onboarding check; combine the profile and relocation reads into one batch).
- `locale` accepts all three values from now on; the web app only ships English until R3 and falls back to English.
- `currency` is validated only by shape; display uses `Intl.NumberFormat`, which accepts any ISO 4217 code.
- Changing the currency does **not** convert stored amounts; the settings screen warns about it (S-R1-081). Amounts are stored in the currency that was active when they were entered (`HousingInputs.currency`).
- Edge cases: display name of spaces → 422; unknown locale → 422.

## 4. Steps
1. Schema + migration (`--name profile`); repository; service; route changes; client method.
2. Replace the `"USD"`/`"en"` constants in the relocation and dashboard responses with profile values.
3. Tests → pass.
4. Commit: `feat(api): add profile preferences endpoint (S-R1-022)`.

## 5. Acceptance criteria
- AC1: Given a new user, when `GET /api/v1/me` is called, then `profile` holds the defaults and no `profile` row was written.
- AC2: Given `PATCH {"currency":"EUR","units":"imperial"}`, then `GET /me`, `GET /relocation` and `GET /dashboard` report `EUR`.
- AC3 (negative): Given `{"currency":"eur"}` or `{"locale":"fr"}`, then 422.
- AC4 (negative): Given an empty object, then 422 "Nothing to change".
- AC5: `x-db-calls` ≤ 3 for both routes.

## 6. Tests to write
`apps/api/test/me-profile.test.ts`: AC1–AC5; "profiles are per user".

## 7. Verification commands
```bash
pnpm --filter @slj/api db:migrate:local && pnpm --filter @slj/api test   # expected: pass
pnpm typecheck && pnpm lint                                              # expected: exit 0
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR/.env.example updated if relevant
- [ ] Safety rules (spec §23) not violated

## 9. Stop conditions
- The web app's `MeResponse` usage breaks typecheck: add the new field handling in `apps/web/src/app/session.tsx` only as far as needed to compile; no UI in this story.

## 10. Rollback / undo note
`git revert`; the table can remain.

## 11. Out of scope
Age attestation and legal versions (`S-R1-032`); settings UI (`S-R1-081`); currency conversion (parked).

## 12. Execution record

- **Result:** DONE
- **When / branch / commit / PR:** 2026-12-04 · `claude/project-thread-848sv7` · `29b36a368a` — `feat(api): add profile preferences endpoint (S-R1-022)` · PR pending

### What changed
- Each person now has settings: display name, language, currency, units and analytics consent. New people get defaults (English, USD, metric, consent unset) without a database row being written.
- `PATCH /api/v1/me` changes any subset of them; `GET /api/v1/me` now returns them in `profile`.
- Currency in `/relocation`, `/onboarding` and `/dashboard` responses now comes from the person's settings instead of a hard-coded USD.
- New table `profile` (migration 0005); the API client has `updateMe`.

### Where to look
- `apps/api/src/http/routes/me.ts` — GET and PATCH `/api/v1/me`
- `apps/api/src/modules/identity/` — `Profile` type, defaults, `ProfileService`
- `apps/api/src/infra/db/repositories/profile-repository.ts` — reads defaults when no row, upsert
- `apps/api/migrations/0005_profile.sql` — table (applied by deploy.yml on merge)
- `packages/contracts/src/me.ts` — `ProfileSchema`, `UpdateMeRequestSchema`
- `apps/api/test/me-profile.test.ts` — the tests

### Decisions and why
- Profile and onboarding status are read in one D1 batch, and the settings ride in the existing onboarding snapshot and user-context batches, so no route gained a database call.
- `PLAN_LOCALE`/`PLAN_CURRENCY` replaced by the profile values for the dashboard snapshot; the plan generator still writes English (only English ships until R3).
- Housing evaluation still insists on USD (`housing-service.ts` is not on the story's file list); see follow-ups.

### Verification
| Command | Result |
|---|---|
| `pnpm typecheck` | pass |
| `pnpm lint` | pass |
| `pnpm test` | pass: domain 127, contracts 7, api-client 16, web 274, api 199 |

### Acceptance criteria
| AC | Result | Evidence |
|---|---|---|
| AC1 | PASS | test `AC1: a new user gets the defaults and no row is written` |
| AC2 | PASS | test `AC2: a PATCH changes GET /me, /relocation and /dashboard …` |
| AC3 | PASS | tests `AC3` (currency eur, locale fr, blank name, bad units → 422, nothing written) |
| AC4 | PASS | test `AC4: an empty object is 422 'Nothing to change'` |
| AC5 | PASS | test `AC5` (x-db-calls ≤ 3 for GET and PATCH) |

### Deviations from the story
Web test fixtures got a `profile` field (new `apps/web/src/test/profile.ts`) so typecheck passes, as stop condition S9 allows; no UI.

### Follow-ups for the founder
- Housing evaluation (`apps/api/src/modules/housing/housing-service.ts`) still requires USD amounts, so a person who switches currency cannot evaluate housing until that is wired to the profile. It needs its own story (S-R1-081 settings UI will make this reachable).

### Re-check and rollback
`pnpm --filter @slj/api test -- me-profile`. Undo: `git revert 29b36a368a`; the `profile` table can stay (rollback note in the story).

### History
- 2026-12-04 — status -> IN PROGRESS
- 2026-12-04 — status -> DONE (commit 29b36a368a)
- 2026-12-04 — PR opened: https://github.com/alpeshrpatel/student-life-journey/pull/33
