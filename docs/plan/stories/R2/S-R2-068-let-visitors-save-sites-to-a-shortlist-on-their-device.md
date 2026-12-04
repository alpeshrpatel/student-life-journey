# S-R2-068 — Let visitors save sites to a shortlist on their device

**Status:** DONE · in review · commit `b019725c17` · PR https://github.com/alpeshrpatel/student-life-journey/pull/30   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R2 |
| Epic | Growth |
| Type | feature |
| Size | M (≤half day) |
| Priority | P2 |
| Depends on | S-R2-063, S-R2-066 |
| Blocks | S-R2-070, S-R2-072 |
| Executor tier | Tier-2 — one script, browser storage, clear failure handling |
| Platforms | web |
| Parallel-safe with | S-R2-009 to S-R2-062 except S-R2-063, S-R2-066, S-R2-067, S-R2-069 to S-R2-072 |

> **Context (2026-12-01):** Builds on the public `/resources` page added by PR #26 (`feat/resources-hub`, a no-story commit): `apps/site/src/pages/resources.astro`, `apps/site/src/content/resources.ts` (55 sites in 10 groups, all copy in one file), `apps/site/test/resources.test.mjs`. The site is static, ships no JavaScript today, and its `_headers` allow only this host (`script-src 'self'`, `img-src 'self' data:`, `font-src 'self'`, `connect-src 'self'`).

## 1. Why
Students compare several sites over days. A save button on each card, and a short list of what they saved, makes the page a place to come back to, with no account needed.

## 2. Context pack
- Relevant docs: ADR-0031 (from `S-R2-063`); `docs/plan/11_GO_TO_MARKET.md` §13 (privacy).
- **Files to read first:** `apps/site/src/components/site-card.astro`, `apps/site/src/pages/resources.astro`, `apps/site/test/script-pages.json`.
- **Files to create:** `apps/site/src/scripts/resources-shortlist.ts`, `apps/site/src/scripts/shortlist-core.ts` (pure: add, remove, clean, to text), `apps/site/test/shortlist-core.test.mjs`.
- **Files to modify:** `apps/site/src/components/site-card.astro`, `apps/site/src/pages/resources.astro`, `apps/site/e2e/resources.spec.ts`.
- **Files you must NOT touch:** `apps/web/**`, `apps/api/**`.
- Env vars: none.

## 3. Design notes
- **Save button** on each card, beside (not inside) the link so a click does not open the site: a toggle button with `aria-pressed`, accessible name "Save Zillow" / "Saved: Zillow", a bookmark icon, 44 px target. Rendered `hidden`; the script reveals it, so without a script there is no dead button.
- **Shortlist panel** at the top, below the header: title "Your shortlist", a count, the saved sites as links (same new-tab rules), a remove button each, "Clear all" and "Copy list" (name and address per line, written with `navigator.clipboard`, falling back to selecting a read-only text box). Empty: "Save sites with the bookmark button. They stay on this device.".
- **Storage:** key `slj.resources.shortlist` in `localStorage`, a JSON array of site slugs (the `logoSlug` of S-R2-065), at most 100. On load, slugs not in the page are dropped (a site may be removed later). Updates in another tab arrive through the `storage` event.
- **Storage unavailable** (private mode, blocked): the script catches the error, keeps the buttons hidden and the panel hidden; no console error.
- **Privacy:** stays on the device; nothing is sent anywhere, nothing is shared; say so in one line under the panel title ("Saved on this device only."). No cookies.

## 4. Steps
1. `shortlist-core.ts` with tests first (idempotent add, unknown slug dropped, cap, text format).
2. Button, panel, storage and the `storage` event.
3. e2e: save two, reload, remove one, clear.
4. Commit: `feat(site): add a saved-sites shortlist to Resources (S-R2-068)`.

## 5. Acceptance criteria
- AC1: Given a visitor presses "Save Zillow", then the button reads "Saved: Zillow" (`aria-pressed="true"`), the panel lists Zillow, and the count is 1.
- AC2: Given the page is reloaded, then Zillow is still saved; given "Remove", then it is gone after a reload too.
- AC3: Given "Copy list", then the clipboard (or the fallback text box) contains one line per saved site, with its name and address.
- AC4: Given storage throws, then no save button or panel is visible and the console has no error.
- AC5 (negative): Given any save, remove or clear, then no network request is made and no cookie is set.
- AC6 (negative): Given storage holds a slug that is not a site on the page, then it is ignored and removed, and the count excludes it.
- AC7: Given two tabs, then a save in one shows in the other without a reload.

## 6. Tests to write
`apps/site/test/shortlist-core.test.mjs` (AC2 logic, AC6, the cap); `apps/site/e2e/resources.spec.ts` (AC1 to AC5, AC7; AC4 by a context script that makes `localStorage` throw).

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
- You want accounts or sync across devices: stop; that is a separate story.
- You want to count saves for analytics: stop (no tracking).

## 10. Rollback / undo note
`git revert` removes the buttons and panel; saved data in browsers is left unused and harmless.

## 11. Out of scope
Sync across devices; sharing a shortlist by link; ratings and comments (needs the API, a database table, sign-in and moderation).

## 12. Execution record

- **Result:** DONE
- **When / branch / commit / PR:** 2026-12-03 · `feat/resources-experience` · `b019725c17` — `feat(site): add a saved-sites shortlist to Resources (S-R2-068)` · https://github.com/alpeshrpatel/student-life-journey/pull/30

### What changed
- Bookmark on each card; a list on this device with copy and clear

### Where to look
- `apps/site/src/scripts/resources-shortlist.ts`, `shortlist-core.ts`

### Decisions and why
- Nothing is written to storage until something is saved.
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
| AC1 | PASS | e2e saved sites |
| AC2 | PASS | e2e saved sites (reload, remove) |
| AC3 | PASS | e2e clipboard text |
| AC4 | PASS | e2e blocked storage |
| AC5 | PASS | e2e saved sites: no request |
| AC6 | PASS | `shortlist-core.test.mjs` |
| AC7 | PASS | e2e two tabs |

### Deviations from the story
The bookmark is drawn in CSS rather than as an icon element.

### Follow-ups for the founder
none

### Re-check and rollback
`pnpm --filter @slj/site test && pnpm --filter @slj/site e2e`. Undo by reverting the pull request.

### History
- 2026-12-03 — status -> IN PROGRESS
- 2026-12-03 — status -> DONE (commit b019725c17)
- 2026-12-03 — PR opened: https://github.com/alpeshrpatel/student-life-journey/pull/30
