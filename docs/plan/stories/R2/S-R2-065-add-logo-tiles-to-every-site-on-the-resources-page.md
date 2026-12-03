# S-R2-065 — Add logo tiles to every site on the Resources page

**Status:** DONE* · in review* · commit `e6fc054d9a` · PR https://github.com/alpeshrpatel/student-life-journey/pull/30   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R2 |
| Epic | Growth |
| Type | feature |
| Size | M (≤half day) |
| Priority | P2 |
| Depends on | S-R2-064 |
| Blocks | S-R2-066 |
| Executor tier | Tier-2 — a component, an asset folder and checks, following a written ADR |
| Platforms | web |
| Parallel-safe with | S-R2-009 to S-R2-062 except S-R2-064, S-R2-066 to S-R2-072 |

> **Context (2026-12-01):** Builds on the public `/resources` page added by PR #26 (`feat/resources-hub`, a no-story commit): `apps/site/src/pages/resources.astro`, `apps/site/src/content/resources.ts` (55 sites in 10 groups, all copy in one file), `apps/site/test/resources.test.mjs`. The site is static, ships no JavaScript today, and its `_headers` allow only this host (`script-src 'self'`, `img-src 'self' data:`, `font-src 'self'`, `connect-src 'self'`).

## 1. Why
A page of 55 text links is hard to scan. A small logo beside each name lets people find "Zillow" or "Google Flights" by eye, and a consistent tile makes the page look finished.

## 2. Context pack
- Relevant docs: ADR-0032 (from `S-R2-064`, binding); `docs/plan/07_UX_DESIGN_SYSTEM.md` §5 (tokens), §3 (voice).
- **Files to read first:** `apps/site/src/content/resources.ts`, `apps/site/src/pages/resources.astro`, `apps/site/src/lib/tokens.ts`, `docs/plan/adr/ADR-0032-third-party-logos.md`.
- **Files to create:** `apps/site/src/components/logo-tile.astro`, `apps/site/public/logos/<slug>.svg` (or `.png`, one file per site that has a logo), `apps/site/public/logos/LICENSES.md`, `apps/site/test/logos.test.mjs`.
- **Files to modify:** `apps/site/src/pages/resources.astro` (use the tile), `apps/site/src/content/resources.ts` (a `logoSlug(name)` helper; no per-site boilerplate).
- **Files you must NOT touch:** `apps/web/**`, `apps/api/**`, `apps/site/public/_headers`.
- Env vars: none.

## 3. Design notes
- `logoSlug(name)` = lower-case, non-letters to `-` ("Google Flights" → `google-flights`). A site has a logo if `public/logos/<slug>.svg` or `.png` exists at build time (read with `fs`); otherwise it gets a **lettermark tile**: its first letter on the `selected` / `on-selected` tokens, drawn as a `<span aria-hidden="true">`.
- Tile: 40 × 40 px, 2 px radius token, a 1 px `rule` border so white logos do not vanish on the ground colour. The image is `<img alt="" width="40" height="40" loading="lazy" decoding="async">`: it is decoration because the site name is right beside it, so the link's accessible name does not change.
- Logos are files on this host; **never** hotlinked (`img-src 'self' data:`). Each file is at most 6 KB; SVGs contain no `<script>`, no `<foreignObject>`, no external `href` and no embedded raster image.
- `LICENSES.md` has one row per logo: file, site, where it came from (URL), licence or terms, date fetched, and who may ask for removal (the ADR-0032 contact). A logo with no row fails the test.
- Follow ADR-0032 for the exceptions list: those sites keep the lettermark.
- Do not recolour or crop a logo; if it does not fit the square, centre it with padding (`object-fit: contain`).

## 4. Steps
1. Read ADR-0032. Collect logos only from the sources it allows; record each in `LICENSES.md`.
2. Build `logo-tile.astro` and the helper; use it in `resources.astro`.
3. Tests; check at 320 and 1280 px; check the lettermark tiles look intentional.
4. Commit: `feat(site): add logo tiles to the Resources page (S-R2-065)`.

## 5. Acceptance criteria
- AC1: Given the built `/resources`, then each of the 55 sites shows one tile, which is a logo image or a lettermark.
- AC2: Given every file in `public/logos/`, then it is at most 6 KB, is referenced by a site, and has a row in `LICENSES.md`; and the folder's total is at most 150 KB.
- AC3 (negative): Given the built page, then no `<img>`, CSS `url()` or `srcset` points at another host, and an SVG with a `<script>`, `<foreignObject>` or external `href` fails the test.
- AC4: Given a screen reader reads a site link, then its name is unchanged (for example "Zillow, opens in a new tab") and the logo is not announced.
- AC5: Given a site on the ADR-0032 exceptions list, then it shows a lettermark, not a logo.
- AC6: Given the page at 320 px, then there is no horizontal scroll and every link target is at least 44 px high.

## 6. Tests to write
`apps/site/test/logos.test.mjs` (AC1 to AC3, AC5); the existing e2e size loop covers AC6; axe in the existing loop covers AC4.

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
- You cannot tell whether a logo's terms allow it: use a lettermark and note it in `LICENSES.md`.
- You are about to fetch a logo at build time from another host: stop; files are committed.

## 10. Rollback / undo note
`git revert` removes the tiles; the page returns to text rows.

## 11. Out of scope
Dark theme (the site is light only); animated logos; logos in the app (`apps/web`).

## 12. Execution record

- **Result:** DONE*
- **When / branch / commit / PR:** 2026-12-03 · `feat/resources-experience` · `e6fc054d9a` — `feat(site): add logo tiles to the Resources page (S-R2-065)` · https://github.com/alpeshrpatel/student-life-journey/pull/30

### What changed
- Every site has a tile: its own icon where it could be fetched (43), otherwise its first letter

### Where to look
- `apps/site/public/logos/` and `LICENSES.md`
- `apps/site/scripts/fetch-assets.mjs`
- `apps/site/src/components/logo-tile.astro`

### Decisions and why
- Icons are the sites' own (founder, 2026-12-03). Sites that refused the request keep a letter; no refusal was worked around. WebP instead of SVG or PNG, because it is far smaller.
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
| AC1 | PASS | `logos.test.mjs` |
| AC2 | PASS | `logos.test.mjs` |
| AC3 | PASS | `logos.test.mjs` images test; build test |
| AC4 | PASS | tiles are `aria-hidden`; e2e axe |
| AC5 | NOT RUNNABLE LOCALLY | ADR-0032 lists no exceptions yet |
| AC6 | PASS | e2e size loop |

### Deviations from the story
(1) Built while S-R2-064 is still open, at the founder's request. (2) WebP files. (3) The slug helper is `logoSlug` in `resources.ts`.

### Follow-ups for the founder
Finish S-R2-064 (`docs/human-tasks/S-R2-064.md`).

### Re-check and rollback
`pnpm --filter @slj/site test && pnpm --filter @slj/site e2e`. Undo by reverting the pull request.

### History
- 2026-12-03 — status -> IN PROGRESS
- 2026-12-03 — status -> DONE* (commit e6fc054d9a)
- 2026-12-03 — PR opened: https://github.com/alpeshrpatel/student-life-journey/pull/30
