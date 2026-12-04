# S-R1-078 — Build housing compare view

**Status:** DONE · in review · commit `19be57b304` · PR https://github.com/alpeshrpatel/student-life-journey/pull/33   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R1 |
| Epic | Housing |
| Type | feature |
| Size | S (≤2 h) |
| Priority | P1 |
| Depends on | S-R1-024, S-R1-076 |
| Blocks | S-R1-089 |
| Executor tier | Tier-2 — saved options, switcher and a comparison table |
| Platforms | web |
| Parallel-safe with | S-R1-071 to S-R1-074, S-R1-077, S-R1-079 to S-R1-081 |

## 1. Why
Movers decide between two or three places. Saving options and seeing them side by side, with a deterministic recommendation sentence, completes the housing feature (spec §3.5 "compare options").

## 2. Context pack
- Relevant docs: `docs/plan/07_UX_DESIGN_SYSTEM.md` §2.6 (option switcher, compare view, save states — binding).
- **Files to read first:** `apps/web/src/screens/housing/{housing-screen.tsx,housing-form.tsx,housing-result.tsx}`, `packages/contracts/src/housing.ts`, `apps/web/src/ui/segmented-control.tsx`.
- **Files to create:** `apps/web/src/screens/housing/housing-compare.tsx`, `apps/web/src/screens/housing/compare-recommendation.ts`, `apps/web/src/lib/queries/use-housing-options.ts`, `apps/web/src/lib/mutations/use-save-housing-option.ts`, `apps/web/src/screens/housing/housing-compare.test.tsx`.
- **Files to modify:** `apps/web/src/screens/housing/housing-screen.tsx` (switcher, save button, compare mode), `apps/web/src/i18n/locales/en/housing.json`.
- **Files you must NOT touch:** API code.
- Env vars: none.

## 3. Design notes
- Switcher above the columns: a horizontally scrollable row of buttons (not `SegmentedControl`, which is limited to four options) — one per saved option ("{label} · {monthly total}"), then "Compare" and "+ New". `aria-pressed` marks the active one. Selecting a saved option loads its `inputs` and `riskKeys` into the form and shows its `evaluation` in the result panel (explanation: template from a fresh `?explain=0` call).
- "Save option" (`Button variant="secondary"`, visible after a result): `useSaveHousingOption()` → `POST /housing/options` with an `Idempotency-Key`, body `{ label: label || "Option {n}", inputs, riskKeys, inputSource }` (`PASTE` when any field came from the paste flow, else `MANUAL`); when a saved option is active the button reads "Update option" and sends `PATCH`. Success → toast "Option saved", `invalidate(client, "housingOptionChanged")`; 409 → inline "You have 10 saved options. Remove one to add another."
- "Remove" (ghost button beside "Update option") → `DELETE` → toast "Option removed" with "Undo" is **not** offered (archive is not reversible from the client); ask for confirmation through a second click: the button label changes to "Remove — are you sure?" for 4 seconds.
- `HousingCompare` (shown when "Compare" is active): with fewer than two options → `StateBlock` "Save two options to compare them."; otherwise a `<table>` with a `<caption>` "Compare saved options", a header row of option labels (`<th scope="col">`) and rows (`<th scope="row">`): Real monthly cost; Move-in cash; vs. budget (verdict words); Headroom per month (`budget − monthly`, "—" without a budget; negative shown as "{amount} over"); Internet (amount or "not included"); Safety flags (count, "none"). The best value per numeric row is bold **and** followed by the text "(lowest)" / "(most headroom)". At most three options are compared at once (the three most recently updated; a note says so when there are more). The table scrolls horizontally inside its container below 640 px.
- `compare-recommendation.ts` (pure, tested): `recommend(options: HousingOption[]): { key: string; vars: Record<string, string> }` → rules in order: all options have risk flags → `compare.rec.allRisky` ("Every option has a safety flag. Verify each one before paying anything."); exactly one option without risk flags and it is not `OVER` → `compare.rec.onlyClean` ("{label} is the only option without safety flags."); otherwise the option with the lowest monthly total among those not `OVER` → `compare.rec.lowest` ("{label} has the lowest real monthly cost at {amount}."); all `OVER` → `compare.rec.allOver` ("All options are over your housing budget. The closest is {label}."). The sentence is followed by the disclaimer from S-R1-076. No model is involved.
- Edge cases: two options with identical totals → the first saved wins and the sentence says "lowest"; options saved in another currency than the current profile currency are shown with their own currency and excluded from the recommendation (note: "Saved in {currency}; not compared").

## 4. Steps
1. Hooks; recommendation function with tests.
2. Switcher, save/update/remove, compare table.
3. Tests → pass.
4. Commit: `feat(web): build housing compare view (S-R1-078)`.

## 5. Acceptance criteria
- AC1: Given a result and "Save option", then a POST is sent, the toast shows and the option appears in the switcher.
- AC2: Given two saved options, when "Compare" is chosen, then the table lists both with row headers, the lower monthly cost is bold with "(lowest)", and the recommendation sentence names the right option.
- AC3: Given one saved option, then "Save two options to compare them." is shown.
- AC4 (negative): Given the tenth-option conflict (409), then the limit message is shown and nothing changes.
- AC5: Given a saved option selected in the switcher, then the form holds its values and the result panel shows its evaluation.
- AC6 (negative): Given all options with risk flags, then the recommendation is the "Every option has a safety flag…" sentence and names no option as best.
- AC7: Given the table, then axe reports no violations (`caption`, `scope` present).

## 6. Tests to write
`housing-compare.test.tsx`: AC1–AC7; unit tests for `recommend` covering the four rules and the tie.

## 7. Verification commands
```bash
pnpm --filter @slj/web test     # expected: pass
pnpm typecheck && pnpm lint     # expected: exit 0
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR/.env.example updated if relevant
- [ ] Safety rules (spec §23) not violated

## 9. Stop conditions
- You are about to rank by "quality", "neighbourhood" or anything not in the saved numbers: stop.

## 10. Rollback / undo note
`git revert`.

## 11. Out of scope
Sharing a comparison (parked); AI commentary on the comparison (parked).

## 12. Execution record

- **Result:** DONE
- **When / branch / commit / PR:** 2026-12-04 · `claude/project-thread-848sv7` · `19be57b304` — `feat(web): build housing compare view (S-R1-078)` · PR pending

### What changed
- The Housing screen has a row of saved places (`label · monthly cost`), plus Compare and New. Choosing a place loads its numbers and result; running the numbers shows Save option (or Update option for a saved place) and Remove (asks twice, resets after 4 seconds).
- Compare shows up to three places in a table: real monthly cost, move-in cash, verdict, headroom, internet and safety flags. The best value in each numeric row is bold and says '(lowest)' or '(most headroom)'. Above the table is one deterministic sentence (no AI).
- Motion: switcher buttons and table columns rise in one after another, and each column has a budget meter that fills from the left (amber when tight or over). Reduced motion turns all of it off.
- A 409 from the server shows 'You have 10 saved options. Remove one to add another.'

### Where to look
- `apps/web/src/screens/housing/housing-screen.tsx` — switcher, save/update/remove
- `apps/web/src/screens/housing/housing-compare.tsx` — table and meters
- `apps/web/src/screens/housing/compare-recommendation.ts` — the four rules plus tie and currency handling
- `apps/web/src/lib/queries/use-housing-options.ts`, `lib/mutations/use-save-housing-option.ts`
- `apps/web/src/styles/app.css` — `rise-in` and `meter-grow` keyframes
- screenshots: project files `r1-compare/`

### Decisions and why
- The meter is decorative (aria-hidden); the numbers and verdict words carry the meaning.
- Options saved in another currency than the profile's appear with their own currency, show a note, and are never marked best or used in the sentence.
- The result for a saved place comes from the stored evaluation (judged today), so no extra server call is made when switching places.
- `inputSource` is always MANUAL until the paste flow (S-R1-077) exists.
- Rule order for the sentence: all flagged, then the only clean option (if not over budget), then lowest cost among options within budget, then all over budget (closest named).

### Verification
| Command | Result |
|---|---|
| `pnpm typecheck` | pass |
| `pnpm lint` | pass |
| `pnpm --filter @slj/web test` | pass (302) |
| `manual: local Worker with 3 saved places, screenshots at 1280 and 390 px` | looked right; see r1-compare/ |

### Acceptance criteria
| AC | Result | Evidence |
|---|---|---|
| AC1 | PASS | test `AC1: Save option posts once with an idempotency key…` |
| AC2 | PASS | test `AC2: two options compare in a table…` |
| AC3 | PASS | test `AC3: one option asks for a second` |
| AC4 | PASS | test `AC4: a 409 shows the limit message…` |
| AC5 | PASS | test `AC5: choosing a saved option fills the form…` |
| AC6 | PASS | unit test `AC6: every option flagged names none as best` |
| AC7 | PASS | test `AC7: the compare table has no axe violations` |

### Deviations from the story
none

### Follow-ups for the founder
On phones the table scrolls sideways inside its box (as the story says). A sticky first column would help and is a small follow-up.

### Re-check and rollback
`pnpm --filter @slj/web test -- housing`. Undo: `git revert 19be57b304`.

### History
- 2026-12-04 — status -> IN PROGRESS
- 2026-12-04 — status -> DONE (commit 19be57b304)
- 2026-12-04 — PR opened: https://github.com/alpeshrpatel/student-life-journey/pull/33
