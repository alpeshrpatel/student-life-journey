# S-R2-069 — Add a "What do you need?" picker to the Resources page

**Status:** TODO   <!-- TODO / IN PROGRESS / DONE / BLOCKED. The executor updates this line and docs/BOARD.md. -->

| Field | Value |
|---|---|
| Release | R2 |
| Epic | Growth |
| Type | feature |
| Size | S (≤2 h) |
| Priority | P2 |
| Depends on | S-R2-063, S-R2-066 |
| Blocks | S-R2-072 |
| Executor tier | Tier-2 — content plus one small script |
| Platforms | web |
| Parallel-safe with | S-R2-009 to S-R2-062 except S-R2-063, S-R2-066 to S-R2-068, S-R2-070 to S-R2-072 |

> **Context (2026-12-01):** Builds on the public `/resources` page added by PR #26 (`feat/resources-hub`, a no-story commit): `apps/site/src/pages/resources.astro`, `apps/site/src/content/resources.ts` (55 sites in 10 groups, all copy in one file), `apps/site/test/resources.test.mjs`. The site is static, ships no JavaScript today, and its `_headers` allow only this host (`script-src 'self'`, `img-src 'self' data:`, `font-src 'self'`, `connect-src 'self'`).

## 1. Why
A newcomer may not know which group helps. A row of plain-language needs ("I need a place to live", "I need a flight") gets them to the right group at once, with a few starting sites named.

## 2. Context pack
- Relevant docs: `docs/plan/07_UX_DESIGN_SYSTEM.md` §3 (voice); `docs/plan/11_GO_TO_MARKET.md` §3 (what we never say).
- **Files to read first:** `apps/site/src/content/resources.ts`, `apps/site/src/pages/resources.astro`, `apps/site/src/components/resource-group.astro`.
- **Files to create:** `apps/site/src/components/need-picker.astro`, `apps/site/src/scripts/resources-picker.ts`.
- **Files to modify:** `apps/site/src/content/resources.ts` (a `needs` list), `apps/site/src/pages/resources.astro`, `apps/site/test/resources.test.mjs`.
- **Files you must NOT touch:** `apps/web/**`, `apps/api/**`.
- Env vars: none.

## 3. Design notes
- `needs` in `resources.ts`: `{ id, label, group, starters: [site names] }`, ten entries: "Find a place to live" → renting; "Check a place is real and safe" → walkthroughs; "Learn the neighbourhood" → maps; "Meet people" → communities; "Book a flight" → flights; "Get around" → getting-around; "Set up money and a phone" → money; "Furnish my room" → furnishing; "Find work" → jobs; "Find things to do" → things-to-do. Each shows up to three **starters** by name.
- **Without a script** each need is a normal link to `#group-id`. **With a script** it also moves focus to that group's heading (so a keyboard user lands there) and briefly highlights the group (a class that fades, no motion when reduced motion is set). If `S-R2-067` is present, it also clears any filter.
- **Honesty:** starters are chosen for being well known, not ranked; the picker says "Where to start", never "best" or "recommended". There is no sponsorship and no ordering by payment. Once ratings exist, a later story may order starters by rating.
- Starter names must be sites in the same group; a test enforces it.

## 4. Steps
1. Add `needs` and a test that each starter exists in its group.
2. Component, then the small script.
3. Commit: `feat(site): add a needs picker to Resources (S-R2-069)`.

## 5. Acceptance criteria
- AC1: Given `/resources`, then the picker lists each need as a link to an existing group section, with up to three starter names.
- AC2: Given a need is activated with the script on, then focus is on that group's `<h2>` and the group is highlighted.
- AC3: Given scripts are off, then each need still jumps to its group.
- AC4 (negative): Given the page text, then none of "best", "recommended", "top rated", "#1" appears.
- AC5 (negative): Given `needs`, then every starter is a site in the need's own group, and every need points at an existing group.

## 6. Tests to write
`apps/site/test/resources.test.mjs` (AC1, AC4, AC5); `apps/site/e2e/resources.spec.ts` (AC2, AC3).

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
- You want to rank starters or write "popular with students": stop; there is no data yet.

## 10. Rollback / undo note
`git revert` removes the picker.

## 11. Out of scope
Personalised suggestions from the user's plan (the app knows their route; the public page does not); rating order.
