# S-R2-067 — Add search and group filter to the Resources page

**Status:** TODO   <!-- TODO / IN PROGRESS / DONE / BLOCKED. The executor updates this line and docs/BOARD.md. -->

| Field | Value |
|---|---|
| Release | R2 |
| Epic | Growth |
| Type | feature |
| Size | M (≤half day) |
| Priority | P2 |
| Depends on | S-R2-063, S-R2-066 |
| Blocks | S-R2-070, S-R2-072 |
| Executor tier | Tier-2 — one script with a tested pure function |
| Platforms | web |
| Parallel-safe with | S-R2-009 to S-R2-062 except S-R2-063, S-R2-066, S-R2-068 to S-R2-072 |

> **Context (2026-12-01):** Builds on the public `/resources` page added by PR #26 (`feat/resources-hub`, a no-story commit): `apps/site/src/pages/resources.astro`, `apps/site/src/content/resources.ts` (55 sites in 10 groups, all copy in one file), `apps/site/test/resources.test.mjs`. The site is static, ships no JavaScript today, and its `_headers` allow only this host (`script-src 'self'`, `img-src 'self' data:`, `font-src 'self'`, `connect-src 'self'`).

## 1. Why
With 55 sites a visitor wants to type "flights" or tap "Jobs" and see only that. The page shipped without search because it had no script; `S-R2-063` allows one.

## 2. Context pack
- Relevant docs: ADR-0031 (from `S-R2-063`); `docs/plan/07_UX_DESIGN_SYSTEM.md` §2.3 (states), §10 (empty state copy).
- **Files to read first:** `apps/site/src/pages/resources.astro`, `apps/site/src/components/site-card.astro`, `apps/site/test/script-pages.json`.
- **Files to create:** `apps/site/src/scripts/resources-filter.ts` (the page script), `apps/site/src/scripts/filter-core.ts` (the pure function), `apps/site/test/filter-core.test.mjs`, `apps/site/e2e/resources.spec.ts`.
- **Files to modify:** `apps/site/src/pages/resources.astro`, `apps/site/src/components/{resource-group,site-card}.astro`.
- **Files you must NOT touch:** `apps/web/**`, `apps/api/**`, `apps/site/public/_headers`.
- Env vars: none.

## 3. Design notes
- **Progressive enhancement:** the search box and the group chips are in the HTML with the `hidden` attribute; the script removes it. Without the script the page has jump links and every site visible, and no dead control.
- **Search:** `<input type="search">` with a visible-to-screen-readers label "Search resources". Matches the site name, its description and its group title; case and accent insensitive; every word must match ("cheap flights" needs both). Filters as you type, no button.
- **Group chips:** "All groups" plus the ten groups (single choice, `role="radiogroup"` like the app's chip group). Chosen group and search combine.
- **Result handling:** cards that do not match get `hidden`; a group with no matching card is hidden with its heading; a polite live region says "12 sites"; zero matches shows the empty state "No sites match “{query}”." with the action "Clear search" (copy as in the app's Resources screen from the first version).
- **URL state:** `?q=flights&group=flights` is written with `history.replaceState` (no new history entry per keystroke) and read on load, so a filtered view can be shared.
- **Pure function:** `filterSites(sites, { query, group })` returns the matching ids; it has no DOM access so `node --test` can run it.
- **Privacy:** the query never leaves the page: no `fetch`, no beacon, nothing in `localStorage`; it appears only in the URL the visitor already controls.

## 4. Steps
1. `filter-core.ts` with tests first.
2. The DOM script and the hidden-by-default controls.
3. `e2e/resources.spec.ts`: type, choose a chip, clear, reload with a `?q=` URL.
4. Commit: `feat(site): add search and group filter to Resources (S-R2-067)`.

## 5. Acceptance criteria
- AC1: Given the query "flights", then only the Flights group and its sites are visible, and the live region says "5 sites".
- AC2: Given the chip "Jobs", then only that group shows; given the chip and the query "zzzz", then the empty state shows, and "Clear search" restores all 55 sites.
- AC3: Given `/resources?q=flights`, then the box already contains "flights" and the list is filtered on first paint of the script.
- AC4: Given scripts are off, then no search box or chip is visible and all 55 links are.
- AC5 (negative): Given a search is typed, then no network request is made and nothing is written to `localStorage` or cookies.
- AC6: Given keyboard only, then Tab reaches the box and the chips, arrow keys move between chips, and focus is never lost when a card is hidden.
- AC7: Given the page script, then it is at most 6 KB uncompressed.

## 6. Tests to write
`apps/site/test/filter-core.test.mjs` (AC1, AC2 logic); `apps/site/e2e/resources.spec.ts` (AC1 to AC6); AC7 in the build test.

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
- You want to fetch results from a server or add a search library: stop.
- You want to store the query to "remember" it: stop (AC5).

## 10. Rollback / undo note
`git revert` removes the script; the page still works.

## 11. Out of scope
Saving sites (`S-R2-068`); ranking by rating (needs ratings, a separate story); fuzzy matching.
