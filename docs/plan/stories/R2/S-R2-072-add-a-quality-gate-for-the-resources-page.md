# S-R2-072 — Add a quality gate for the Resources page

**Status:** TODO   <!-- TODO / IN PROGRESS / DONE / BLOCKED. The executor updates this line and docs/BOARD.md. -->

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
