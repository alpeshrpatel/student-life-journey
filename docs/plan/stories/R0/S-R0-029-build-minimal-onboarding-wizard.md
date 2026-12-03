# S-R0-029 — Build minimal onboarding wizard

**Status:** DONE · done · commit `6086667f46` · PR https://github.com/alpeshrpatel/student-life-journey/pull/4   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R0 |
| Epic | Onboarding |
| Type | feature |
| Size | M (≤half day) |
| Priority | P0 |
| Depends on | S-R0-019, S-R0-022, S-R0-025 |
| Blocks | S-R0-034, S-R1-071 |
| Executor tier | Tier-2 — multi-step form with validation and mutation |
| Platforms | web |
| Parallel-safe with | S-R0-026, S-R0-027, S-R0-028 |

## 1. Why
Two short steps collect the facts the skeleton needs and hand the mover to their dashboard.

## 2. Context pack
- Relevant docs: `docs/plan/07_UX_DESIGN_SYSTEM.md` §2.2 (steps 1 and 2, states, copy), §7.
- **Files to read first:** `packages/contracts/src/relocation.ts`, `apps/web/src/ui/field.tsx`, `apps/web/src/ui/input.tsx`, `apps/web/src/ui/button.tsx`, `apps/web/src/lib/api.ts`; `legacy/prototype/src/app/onboarding/wizard.tsx` and `steps-route-money.tsx` (step validation and messages to port).
- **Files to create:** `apps/web/src/screens/onboarding/onboarding-screen.tsx`, `apps/web/src/screens/onboarding/route-step.tsx`, `apps/web/src/screens/onboarding/money-step.tsx`, `apps/web/src/lib/mutations/use-complete-onboarding.ts`, `apps/web/src/i18n/locales/en/onboarding.json`, `apps/web/src/screens/onboarding/onboarding-screen.test.tsx`.
- **Files to modify:** `apps/web/src/app/router.tsx`, `apps/web/src/i18n/index.ts`, `apps/web/package.json` (`react-hook-form@^7.92.0`, `@hookform/resolvers@^7.0.6`, `zod`).
- **Files you must NOT touch:** `packages/contracts/**`, `apps/api/**`.
- Env vars: none.

## 3. Design notes
- One `useForm` for the whole wizard with `zodResolver` over a form schema that mirrors `OnboardingRequestSchema` but takes money as major-unit strings (`monthlyBudget`, `housingBudget`) and converts to minor units on submit (`Math.round(Number(value) * 100)`). "Continue" validates only the current step's fields with `trigger([...])`.
- Step 1 fields: origin, destination, arrivalDate (`type="date"`), arrivalTime (`type="time"`, optional). Step 2: monthlyBudget (`inputMode="decimal"`, prefix `$`), housingStatus (two native radio inputs styled as a two-option group; the segmented control component arrives in R1), housingBudget (shown only when searching). Transport preferences are not asked in R0 (the API default applies).
- Hook: `useCompleteOnboarding()` → `useMutation({ mutationFn: (body) => api.completeOnboarding(body), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["me"] }); navigate("/dashboard", { replace: true }); } })`.
- States to implement: first time, per-field validation errors (copy in the design doc), submitting ("Building your plan…" full-height state naming the destination), submit error banner (answers kept), offline banner with submit disabled.
- `onboarding.json` holds every label, hint, error and button text used here.
- Edge cases: Back keeps entered values; switching to "Already secured" clears and hides the housing budget; Enter submits the current step; date in the past is allowed.

## 4. Steps
1. Add dependencies and the locale file; build the two step components and the screen.
2. Add the mutation hook; wire the route.
3. Tests with a fake `api` → pass.
4. Manual: complete the wizard against the dev API → lands on `/dashboard` placeholder.
5. Commit: `feat(web): build minimal onboarding wizard (S-R0-029)`.

## 5. Acceptance criteria
- AC1: Given valid answers on both steps, when "Show my plan" is pressed, then `api.completeOnboarding` is called once with minor-unit budgets (2400 → 240000) and the app navigates to `/dashboard`.
- AC2 (negative): Given an empty destination, when "Continue" is pressed, then the step does not advance and the message "Tell us both cities so we can plan the journey." is announced.
- AC3 (negative): Given "Still searching" and no housing budget, when submitting, then the message "A rough housing budget is fine." is shown and no request is sent.
- AC4: Given the API rejects, when rendered, then the error banner shows and all entered values are still present.
- AC5: Given step 2, when Back is pressed and Continue again, then earlier values are unchanged.

## 6. Tests to write
`onboarding-screen.test.tsx`: the five criteria; plus loading state text while the mutation is pending.

## 7. Verification commands
```bash
pnpm --filter @slj/web test && pnpm lint && pnpm typecheck   # expected: pass
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated (states: first time, validation, submitting, error, offline)
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR/.env.example updated if relevant
- [ ] Safety rules (spec §23) not violated

## 9. Stop conditions
- The screen file exceeds about 150 lines: split presentational parts into the step files, do not merge steps.

## 10. Rollback / undo note
`git revert`.

## 11. Out of scope
Step 3, autocomplete, age and consent boxes (`S-R1-071`, `S-R1-032`).

## 12. Execution record

_Migrated from the old execution log on 2026-12-02. Entries written from now on follow the template in `docs/plan/EXECUTOR_PROMPT.md` (section G)._

- **Result:** DONE
- **When:** 2026-11-30T19:33Z · **Tier / size:** 2 / M · **Branch:** `claude/project-thread-j864y6`
- **Code commit:** `6086667f46` — `feat(web): build minimal onboarding wizard (S-R0-029)`
- **Size of change:** 11 files changed, 710 insertions(+), 4 deletions(-); main areas: `apps/web/src/screens/onboarding/`, `apps/web/src/lib/mutations/`
- **What changed:**
  - Two-step wizard on one `useForm` + `zodResolver`: Route (cities, native date, optional time) and Money and housing (`$` budget with `inputMode="decimal"`, native radio pair styled as a two-option group, housing budget only while searching). Continue validates the current step with `trigger`; money is sent in minor units.
  - States: first time (focus on "Coming from"), field errors with the design copy (`role="alert"`), "Building your plan for {destination}…", submit-error banner with answers kept, offline banner with submit disabled.
  - `useCompleteOnboarding()` invalidates `["me"]` and replaces to `/dashboard`; `onboarding.json` namespace holds every string.
- **Verification:**
  | Command | Result |
  |---|---|
  | `pnpm --filter @slj/web test` | 130 passed |
  | `pnpm typecheck`, `pnpm lint`, `pnpm depcruise`, `pnpm format:check`, `pnpm --filter @slj/web build` | pass |
  | Manual (step 4) with Playwright against `wrangler dev` + Vite, 390 px and 1280 px: signed out → /signin; test session → /onboarding; wizard → /dashboard; `GET /api/v1/dashboard` 200 `housing.find` | pass |
- **Acceptance criteria:** AC1 PASS — one call with `monthlyBudgetMinor: 240000`, `housingBudgetMinor: 125000`, lands on /dashboard · AC2 PASS — empty destination stays on step 1 and alerts the cities message · AC3 PASS — housing message shown, no request · AC4 PASS — banner shown, all six answers intact · AC5 PASS — Back/Continue keep values · plus pending-state text, offline, Enter submits the step, SECURED sends `null`
- **Deviations:** (1) the form schema and `toRequest` live in `onboarding-form.ts` to keep the screen under ~150 lines (stop condition). (2) `@hookform/resolvers` pinned to the story's `^7.0.6` (7.0.9 installed). (3) The success toast "Your plan is ready." waits for the toast component (S-R1-068). (4) The manual run found that StrictMode's double effect moved focus to `main` on first paint, so Tab skipped the skip link; fixed in `ce7136c26c` (`fix(web)… (S-R0-028)`).
- **Follow-ups for the founder:** none

### History
- 2026-12-02 — record migrated from the old execution log
