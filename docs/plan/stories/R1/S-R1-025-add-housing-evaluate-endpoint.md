# S-R1-025 — Add housing evaluate endpoint

**Status:** DONE · done · commit `8c297be466` · PR https://github.com/alpeshrpatel/student-life-journey/pull/19   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R1 |
| Epic | Housing |
| Type | feature |
| Size | S (≤2 h) |
| Priority | P0 |
| Depends on | S-R1-003, S-R1-004, S-R1-024 |
| Blocks | S-R1-047, S-R1-060, S-R1-075, S-R1-085 |
| Executor tier | Tier-2 — one stateless route over domain functions |
| Platforms | backend |
| Parallel-safe with | S-R1-026 to S-R1-032, S-R1-033 to S-R1-046 |

## 1. Why
"Can I afford this place?" must be answerable without saving anything: type numbers, get costs, verdict and flags (spec §3.5, §25.8). The prototype had a second route that re-ran the same evaluation (defect D-13); there is one route here.

## 2. Context pack
- Relevant docs: `docs/plan/03_ARCHITECTURE.md` §7 (`POST /api/v1/housing/evaluate`, mapping note for `move-in-cost`).
- **Files to read first:** `packages/contracts/src/housing.ts`, `apps/api/src/modules/housing/housing-service.ts`, `apps/api/src/http/routes/housing.ts`.
- **Files to create:** `apps/api/test/housing-evaluate.test.ts`.
- **Files to modify:** `packages/contracts/src/housing.ts`, `apps/api/src/modules/housing/housing-service.ts` (add `evaluate`), `apps/api/src/http/routes/housing.ts`, `packages/api-client/src/client.ts` (method `evaluateHousing`).
- **Files you must NOT touch:** `packages/domain/**`.
- Env vars: none.

## 3. Design notes
- Contract additions (exact):

```ts
export const EvaluateHousingRequestSchema = z.object({
  inputs: HousingInputsSchema,
  riskKeys: z.array(RiskKeySchema).max(5).default([]),
});
export const HousingExplanationSchema = z.object({
  text: z.string(), tips: z.array(z.string()).max(4),
  source: z.enum(["template", "ai"]),
});
export const EvaluateHousingResponseSchema = z.object({
  evaluation: HousingEvaluationSchema,
  explanation: HousingExplanationSchema.nullable(),     // null until S-R1-060
});
```

- `HousingService.evaluate(user, body)`: load the relocation profile and the display profile (one batch) → `evaluateHousing({ inputs, housingBudgetMinor, monthlyBudgetMinor, riskKeys })` → `{ evaluation, explanation: null }`. No write.
- `inputs.currency` must equal the profile currency → 422 otherwise.
- No profile → `ONBOARDING_REQUIRED`.
- Example request: `{"inputs":{"currency":"USD","rent":110000,"utilities":9000,"internet":5000,"transportation":7000,"laundry":3000,"recurringFees":0,"deposit":110000,"applicationFee":5000,"connectivitySetup":4000,"furnitureSetup":30000,"initialGroceries":12000,"transportationSetup":6000},"riskKeys":["NO_WRITTEN_LEASE"]}` → `evaluation.monthly.totalMinor` 134000, `moveIn.totalMinor` 277000, `verdict` `"TIGHT"` (budget 125000), `riskWarning` the mandated sentence.
- Edge cases: `SECURED` user (no housing budget) → verdict `UNKNOWN`; all zeros → totals 0 and flag `UTILITIES_ZERO`.

## 4. Steps
1. Extend the contract, service, route and client.
2. Tests → pass.
3. Commit: `feat(api): add housing evaluate endpoint (S-R1-025)`.

## 5. Acceptance criteria
- AC1: Given the example request and a housing budget of 125000, then the response matches the numbers above.
- AC2: Given a risk key, then `riskWarning` equals `RISK_WARNING` and the verdict is unchanged by it.
- AC3 (negative): Given `rent: -1` or `rent: 10.5`, then 422 with the field path.
- AC4 (negative): Given the request, then no row is written to any table (`housing_option` count unchanged).
- AC5: `x-db-calls` ≤ 2.

## 6. Tests to write
`apps/api/test/housing-evaluate.test.ts`: AC1–AC5; "UNKNOWN without a housing budget"; "currency mismatch → 422".

## 7. Verification commands
```bash
pnpm --filter @slj/api test    # expected: pass
pnpm typecheck && pnpm lint    # expected: exit 0
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR/.env.example updated if relevant
- [ ] Safety rules (spec §23) not violated

## 9. Stop conditions
- You are about to compute any number outside `@slj/domain`: stop — the route only passes values through.

## 10. Rollback / undo note
`git revert`.

## 11. Out of scope
Explanation text and listing extraction (`S-R1-060`); the form (`S-R1-075`).

## 12. Execution record

_Migrated from the old execution log on 2026-12-02. Entries written from now on follow the template in `docs/plan/EXECUTOR_PROMPT.md` (section G)._

- **Result:** DONE
- **When:** 2026-12-01T13:13Z · **Tier / size:** 2 / S · **Branch:** `claude/project-thread-alhquk`
- **Code commit:** `8c297be466` — `feat(api): add housing evaluate endpoint (S-R1-025)`
- **Size of change:**  8 files changed, 316 insertions(+)
- **What changed:**
  - `POST /api/v1/housing/evaluate` (session required): loads the relocation profile, runs `evaluateHousing` from `@slj/domain`, returns `{ evaluation, explanation: null }`; writes nothing.
  - Contracts `packages/contracts/src/housing.ts`: `HousingEvaluationSchema` (copied from S-R1-024) plus the evaluate request/response and explanation schemas. Client method `evaluateHousing`.
- **Verification:** `vitest run test/housing-evaluate.test.ts` 9 pass; `pnpm typecheck`, lint, contracts and api-client tests pass.
- **Acceptance criteria:** AC1 PASS · AC2 PASS · AC3 PASS (path `inputs.rent`) · AC4 PASS (row count over every table unchanged) · AC5 PASS (`x-db-calls` ≤ 2)
- **Deviations:** built before S-R1-024 (story header lists 024 as a dependency; the tracker does not). This story therefore creates `packages/contracts/src/housing.ts`, `modules/housing/housing-service.ts` and `routes/housing.ts`, with `HousingEvaluationSchema` copied exactly from S-R1-024; S-R1-024 will extend these files. AC4 counts rows in every table instead of only `housing_option`, which does not exist yet. Currency is fixed to `USD` like the other routes until S-R1-022.
- **Follow-ups for the founder:** none

### History
- 2026-12-02 — record migrated from the old execution log
