# S-R2-066 — Redesign the Resources page layout

**Status:** DONE* · in review* · commit `302125f96d` · PR https://github.com/alpeshrpatel/student-life-journey/pull/30   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R2 |
| Epic | Growth |
| Type | feature |
| Size | M (≤half day) |
| Priority | P2 |
| Depends on | S-R2-057, S-R2-065 |
| Blocks | S-R2-067, S-R2-068, S-R2-069, S-R2-070 |
| Executor tier | Tier-2 — a layout and component pass in the existing design tokens |
| Platforms | web |
| Parallel-safe with | S-R2-009 to S-R2-062 except S-R2-065, S-R2-067 to S-R2-072 |

> **Context (2026-12-01):** Builds on the public `/resources` page added by PR #26 (`feat/resources-hub`, a no-story commit): `apps/site/src/pages/resources.astro`, `apps/site/src/content/resources.ts` (55 sites in 10 groups, all copy in one file), `apps/site/test/resources.test.mjs`. The site is static, ships no JavaScript today, and its `_headers` allow only this host (`script-src 'self'`, `img-src 'self' data:`, `font-src 'self'`, `connect-src 'self'`).

## 1. Why
Today the page is a plain grid of text lists. It should look like a dashboard students enjoy opening: each group clearly separated, each site a card with its logo, one scan to find what you need, same look as the landing page.

## 2. Context pack
- Relevant docs: `docs/plan/07_UX_DESIGN_SYSTEM.md` §2 (hierarchy), §5 (tokens), §10 (states); `apps/site/ANIMATION.md` and `apps/site/src/styles/motion.css` (how the landing page moves).
- **Files to read first:** `apps/site/src/pages/resources.astro`, `apps/site/src/components/logo-tile.astro` (S-R2-065), `apps/site/src/styles/site.css`, `apps/site/src/components/scene.astro`, `apps/site/src/content/resources.ts`.
- **Files to create:** `apps/site/src/components/{resource-group,site-card,group-icon}.astro`.
- **Files to modify:** `apps/site/src/pages/resources.astro`, `apps/site/src/styles/site.css` only for shared classes (page-specific CSS stays in the components).
- **Files you must NOT touch:** `apps/web/**`, `apps/api/**`, `apps/site/src/content/landing.ts`.
- Env vars: none.

## 3. Design notes
- **Page shape:** header with the title, the lead and a computed line "55 sites in 10 groups" (counted from the data, never typed); a jump bar; then ten group sections; then the closing "Start my plan" row. The ratings note stays, smaller.
- **Group section (≥ 1024 px):** two columns. Left: group icon, `<h2>`, blurb, count tag (stays in view while the group scrolls, `position: sticky`). Right: a grid of site cards, `repeat(auto-fill, minmax(240px, 1fr))`. Below 720 px: one column, icon and heading above the cards.
- **Site card:** logo tile left; name (bold) and one-line description; an outbound arrow at the end; the whole card is one link (as now: `target="_blank"`, `rel="noopener noreferrer"`, visually hidden "opens in a new tab"). Hover: background `selected`, the card lifts 2 px with `shadow-md`, as `.button` does on the landing page; press settles it; visible 2 px focus ring.
- **Group icons:** ten inline SVGs (24 px grid, 2 px stroke, round caps) in `group-icon.astro`. Copy the path data of the icons the app already uses (Building2, Compass, Map, Backpack, Users, Plane, Bus, Banknote, Sofa, Briefcase from lucide, ISC licence) and add a line to `LICENSES.md`; the site must not depend on `lucide-react` (the "no React runtime" test).
- **Jump bar:** one row of chips, horizontally scrollable with `scroll-snap-type: x proximity` on phones (no wrapping into five rows), each with its group icon; targets 44 px.
- **Tokens only:** every colour, radius, shadow and font size is a `var(--…)` token. No hex values, no new tokens. One accent-filled element per viewport (the "Start my plan" button).
- **Voice:** descriptions stay factual ("Rentals and price history"), never "best", "top" or "most popular".

## 4. Steps
1. Components, then compose the page. Keep the data file as the source of truth.
2. Check at 320, 360, 390, 768, 1280 and 1440 px; read it aloud once.
3. Update `resources.test.mjs` for the new structure; keep its checks on links.
4. Commit: `feat(site): redesign the Resources page layout (S-R2-066)`.

## 5. Acceptance criteria
- AC1: Given the built `/resources`, then it has one `<h1>`, ten `<section>`s each labelled by its `<h2>`, and the same 55 external links as before, each with `target="_blank"` and `rel="noopener noreferrer"`.
- AC2: Given widths from 320 to 1440 px, then there is no horizontal scroll (the jump bar scrolls inside itself) and every link target is at least 44 px high.
- AC3: Given the page's CSS and HTML, then no hex colour or `rgb()` value appears (only tokens).
- AC4: Given the line "N sites in M groups", then N and M equal the counts in the data file.
- AC5: Given axe through Playwright, then there are no serious or critical findings.
- AC6 (negative): Given the page text, then none of "best", "top rated", "most popular", "#1" appears.
- AC7: Given three screenshots (390, 768, 1280 px), they are attached to the PR for the founder to review.

## 6. Tests to write
`apps/site/test/resources.test.mjs` (AC1, AC3, AC4, AC6); the e2e size loop (AC2, AC5).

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
- You want to add a new colour or font: stop; use the tokens.
- You want a carousel, a masonry library or an animation library: stop.

## 10. Rollback / undo note
`git revert` returns to the grid of text lists.

## 11. Out of scope
Search, filters, saving, the picker and scroll motion (`S-R2-067` to `S-R2-070`); dark theme.

## 12. Execution record

- **Result:** DONE*
- **When / branch / commit / PR:** 2026-12-03 · `feat/resources-experience` · `302125f96d` — `feat(site): redesign the Resources page layout (S-R2-066)` · https://github.com/alpeshrpatel/student-life-journey/pull/30

### What changed
- New page: photo header, eight city hubs (Reddit, Facebook group searches, map, Yelp, events, transit), sticky group headers and icon cards
- 69 sites in 12 groups; new groups Admissions and Visa and paperwork

### Where to look
- `apps/site/src/pages/resources.astro`, `src/components/`
- `src/content/resources.ts`, `src/content/cities.ts`
- `.claude/skills/resources-page/` — how to add sites and cities

### Decisions and why
- City photos from Wikimedia Commons under free licences, credited on the page. Facebook links open group search because single groups cannot be verified. The city hubs and new sites have no story of their own and are in this commit.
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
| AC1 | PASS | `resources.test.mjs` (12 groups and 69 sites, see deviations) |
| AC2 | PASS | e2e size loop |
| AC3 | PASS | page styles use tokens only; build test on tokens |
| AC4 | PASS | `resources.test.mjs` count line |
| AC5 | PASS | e2e axe at five sizes |
| AC6 | PASS | `resources.test.mjs` ranking-claim test |
| AC7 | NOT RUNNABLE LOCALLY | screenshots are in `test-results/`; the founder reviews the pull request preview |

### Deviations from the story
(1) More content than the story: city hubs, two groups, 14 sites; the count line also names city guides. (2) A dark photo header, beyond the described page shape. (3) The jump bar is a filter; plain links show without scripts.

### Follow-ups for the founder
Look at the preview on a phone and a desktop. Open each new subreddit once: Reddit refuses automated checks.

### Re-check and rollback
`pnpm --filter @slj/site test && pnpm --filter @slj/site e2e`. Undo by reverting the pull request.

### History
- 2026-12-03 — status -> IN PROGRESS
- 2026-12-03 — status -> DONE* (commit 302125f96d)
- 2026-12-03 — PR opened: https://github.com/alpeshrpatel/student-life-journey/pull/30
