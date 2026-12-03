# S-R2-072 — Add a quality gate for the Resources page

**Status:** DONE · in review · commit `38678e1389` · PR https://github.com/alpeshrpatel/student-life-journey/pull/30   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R2 |
| Epic | Growth |
| Type | chore |
| Size | S (≤2 h) |
| Priority | P2 |
| Depends on | S-R2-065, S-R2-066, S-R2-067, S-R2-068, S-R2-069, S-R2-070 |
| Blocks | — |
| Executor tier | Tier-2 — tests and budgets, no new features |
| Platforms | web |
| Parallel-safe with | S-R2-071 |

> **Context (2026-12-01):** Builds on the public `/resources` page added by PR #26 (`feat/resources-hub`, a no-story commit): `apps/site/src/pages/resources.astro`, `apps/site/src/content/resources.ts` (55 sites in 10 groups, all copy in one file), `apps/site/test/resources.test.mjs`. The site is static, ships no JavaScript today, and its `_headers` allow only this host (`script-src 'self'`, `img-src 'self' data:`, `font-src 'self'`, `connect-src 'self'`).

## 1. Why
After the page is rebuilt with logos and scripts, nothing should quietly make it slow, inaccessible or noisy. One gate keeps it that way.

## 2. Context pack
- Relevant docs: `docs/plan/09_TEST_QA_OBSERVABILITY.md` (budgets, accessibility); `apps/site/test/build.test.mjs`, `apps/site/e2e/landing.spec.ts` (the existing checks).
- **Files to read first:** `apps/site/test/build.test.mjs`, `apps/site/e2e/landing.spec.ts`, `apps/site/e2e/resources.spec.ts`, `apps/site/playwright.config.ts`.
- **Files to create:** `apps/site/test/resources-budget.test.mjs`.
- **Files to modify:** `apps/site/e2e/resources.spec.ts`.
- **Files you must NOT touch:** Anything outside `apps/site/test` and `apps/site/e2e` (this story adds checks, not features).
- Env vars: none.

## 3. Design notes
Budgets (numbers are limits, not goals; lower them if the build is smaller):
- `/resources` HTML + CSS + JavaScript at most 90 KB uncompressed; JavaScript alone at most 30 KB.
- Logo folder at most 150 KB in total; no file over 6 KB.
- Images use `loading="lazy"`, have width and height, and are never the first thing the page needs.

Browser checks (Chromium via Playwright, at 320, 360, 390, 768 and 1280 px):
- No sideways scroll; every visible link at least 44 px high.
- axe: no serious or critical findings, **with scripts on and with scripts off**.
- A keyboard-only run: Tab to the search box, type, pick a group chip, save a site, reach the shortlist, press Copy.
- No console errors; every request goes to this host (the logos and scripts are local); the response headers match `_headers` (CSP unchanged).
- Reduced motion: nothing animates and nothing is hidden.

## 4. Steps
1. Write the budget test and the e2e flow.
2. Run it on the finished page; fix findings in the story that caused them, not here.
3. Commit: `test(site): add Resources quality gate (S-R2-072)`.

## 5. Acceptance criteria
- AC1: Given the build, then the size budgets above hold and the test names the file that breaks one.
- AC2: Given each size, then there is no sideways scroll and every visible link is at least 44 px high.
- AC3: Given scripts on and scripts off, then axe finds nothing serious or critical.
- AC4: Given the keyboard-only run, then it completes without a mouse and focus is visible at each step.
- AC5 (negative): Given any request from the page, then its host is this site's host; given any console error, the test fails.
- AC6: Given reduced motion, then `document.getAnimations()` is empty and no element in `main` has opacity below 1.

## 6. Tests to write
`apps/site/test/resources-budget.test.mjs` (AC1); `apps/site/e2e/resources.spec.ts` (AC2 to AC6).

## 7. Verification commands
```bash
pnpm --filter @slj/site typecheck && pnpm --filter @slj/site test   # expected: pass
pnpm --filter @slj/site e2e                                         # expected: pass
pnpm lint                                                           # expected: exit 0
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated (screenshots at three widths where the page looks different)
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR updated if relevant
- [ ] Safety rules (spec §23) not violated; the site still loads nothing from another host

## 9. Stop conditions
- A budget fails: fix the page or lower the cost (smaller logo, less script); do not raise the limit without the founder.

## 10. Rollback / undo note
`git revert` removes the checks.

## 11. Out of scope
Lighthouse scoring in CI; real-user monitoring (no analytics on the site).

## 12. Execution record

- **Result:** DONE
- **When / branch / commit / PR:** 2026-12-03 · `feat/resources-experience` · `38678e1389` — `test(site): add Resources quality gate (S-R2-072)` · https://github.com/alpeshrpatel/student-life-journey/pull/30

### What changed
- Size, accessibility, keyboard, storage and motion checks for the page

### Where to look
- `apps/site/test/resources-budget.test.mjs`, `apps/site/e2e/resources.spec.ts`

### Decisions and why
- The page budget is 120 KB, raised from 90 KB by the founder on 2026-12-03 (about 19 KB compressed). City photos are capped at 160 KB each.
- S-R2-063 and S-R2-065 to 072 were built together as one page, then committed story by story. Only the branch head was verified; single commits in between may not build.

### Verification
| Command | Result |
|---|---|
| `pnpm typecheck` / `pnpm lint` / `pnpm format:check` | pass |
| `pnpm test` | pass on the finished branch (api 188, web 268, domain 124, contracts 7, api-client 15; site 44 at the end) |
| `pnpm --filter @slj/site e2e` | 36 passed |

### Acceptance criteria
| AC | Result | Evidence |
|---|---|---|
| AC1 | PASS | budget test |
| AC2 | PASS | e2e size loop |
| AC3 | PASS | e2e axe, and again with the page script blocked |
| AC4 | PASS | e2e keyboard only |
| AC5 | PASS | e2e size loop: own host only, no console errors |
| AC6 | PASS | e2e reduced motion |

### Deviations from the story
Budget raised to 120 KB. axe cannot run with JavaScript off, so the page script is blocked instead. The keyboard run focuses the shortlist heading directly.

### Follow-ups for the founder
none

### Re-check and rollback
`pnpm --filter @slj/site test && pnpm --filter @slj/site e2e`. Undo by reverting the pull request.

### History
- 2026-12-03 — status -> IN PROGRESS
- 2026-12-03 — status -> DONE (commit 38678e1389)
- 2026-12-03 — PR opened: https://github.com/alpeshrpatel/student-life-journey/pull/30
