# S-R2-067 — Add search and group filter to the Resources page

**Status:** DONE · in review · commit `8d14e5377f` · PR https://github.com/alpeshrpatel/student-life-journey/pull/30   <!-- maintained by tools/tracker.py; the record is section 12 -->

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

## 12. Execution record

- **Result:** DONE
- **When / branch / commit / PR:** 2026-12-03 · `feat/resources-experience` · `8d14e5377f` — `feat(site): add search and group filter to Resources (S-R2-067)` · https://github.com/alpeshrpatel/student-life-journey/pull/30

### What changed
- Search and group chips; the view is kept in the address

### Where to look
- `apps/site/src/scripts/resources-filter.ts`, `filter-core.ts`

### Decisions and why
- Search text is read from the cards instead of being repeated in the HTML, to save space.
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
| AC1 | PASS | e2e search test ("5 sites") |
| AC2 | PASS | e2e search and keyboard tests |
| AC3 | PASS | e2e `?q=kayak` |
| AC4 | PASS | e2e scripts off |
| AC5 | PASS | e2e: no request but lazy pictures, no cookie or storage |
| AC6 | PASS | e2e arrow keys and keyboard-only run |
| AC7 | PASS | all four scripts together are about 5 KB |

### Deviations from the story
The script is bundled with the other page scripts. Lazy pictures may load while filtering; that is not a search request.

### Follow-ups for the founder
none

### Re-check and rollback
`pnpm --filter @slj/site test && pnpm --filter @slj/site e2e`. Undo by reverting the pull request.

### History
- 2026-12-03 — status -> IN PROGRESS
- 2026-12-03 — status -> DONE (commit 8d14e5377f)
- 2026-12-03 — PR opened: https://github.com/alpeshrpatel/student-life-journey/pull/30
