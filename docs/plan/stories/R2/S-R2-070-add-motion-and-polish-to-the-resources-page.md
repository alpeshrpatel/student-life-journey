# S-R2-070 — Add motion and polish to the Resources page

**Status:** TODO   <!-- TODO / IN PROGRESS / DONE / BLOCKED. The executor updates this line and docs/BOARD.md. -->

| Field | Value |
|---|---|
| Release | R2 |
| Epic | Growth |
| Type | feature |
| Size | S (≤2 h) |
| Priority | P2 |
| Depends on | S-R2-066, S-R2-067, S-R2-068 |
| Blocks | S-R2-072 |
| Executor tier | Tier-2 — CSS motion in the landing page's existing style |
| Platforms | web |
| Parallel-safe with | S-R2-009 to S-R2-062 except S-R2-066 to S-R2-069, S-R2-071, S-R2-072 |

> **Context (2026-12-01):** Builds on the public `/resources` page added by PR #26 (`feat/resources-hub`, a no-story commit): `apps/site/src/pages/resources.astro`, `apps/site/src/content/resources.ts` (55 sites in 10 groups, all copy in one file), `apps/site/test/resources.test.mjs`. The site is static, ships no JavaScript today, and its `_headers` allow only this host (`script-src 'self'`, `img-src 'self' data:`, `font-src 'self'`, `connect-src 'self'`).

## 1. Why
The landing page moves as you scroll (S-R2-057). The Resources page should feel part of the same site: cards that settle in, a jump bar that shows where you are, and changes that do not snap.

## 2. Context pack
- Relevant docs: `apps/site/src/styles/motion.css` (how the landing page does it), `apps/site/ANIMATION.md`, `docs/plan/07_UX_DESIGN_SYSTEM.md` §2 (motion).
- **Files to read first:** `apps/site/src/styles/motion.css`, `apps/site/test/build.test.mjs` (the "motion is CSS only" test), `apps/site/e2e/landing.spec.ts` (reduced-motion tests).
- **Files to create:** `apps/site/src/styles/resources-motion.css`.
- **Files to modify:** `apps/site/src/pages/resources.astro` (import the stylesheet), `apps/site/e2e/resources.spec.ts`, `apps/site/test/build.test.mjs`.
- **Files you must NOT touch:** `apps/web/**`, `apps/api/**`.
- Env vars: none.

## 3. Design notes
- **Cards fan in** as their group scrolls into view (CSS `animation-timeline: view()`; transform and opacity only), staggered by card index with a small delay variable. The initial hidden state is written **only** inside `@supports (animation-timeline: view())` and `@media (prefers-reduced-motion: no-preference)`, so browsers without support, and people who ask for less motion, always see every card.
- **Group heading rule** draws in from the left as the section enters.
- **Hover and press** on cards and chips: as `.button` on the landing page (lift 2 px with `shadow-md`, settle on press), logo tile scales to 1.04. Only transform, opacity and box-shadow animate.
- **Jump bar scroll-spy:** the chip for the group in view is highlighted, using scroll-driven animation on the chip where supported; no script.
- **Filter and save changes** (when `S-R2-067` and `S-R2-068` are present): hide and show cards with `@starting-style` and a short opacity fade, and wrap the DOM update in `document.startViewTransition` when it exists. If it does not, the change is instant.
- **Smooth scrolling** to a group only under `prefers-reduced-motion: no-preference`.
- No layout shift: motion never changes the size or position of anything that has been laid out (CLS stays 0).
- Still no library, no video, no carousel.

## 4. Steps
1. The stylesheet; wire into the page.
2. Extend the reduced-motion e2e test to `/resources`.
3. Commit: `feat(site): add motion to the Resources page (S-R2-070)`.

## 5. Acceptance criteria
- AC1: Given reduced motion is requested, then `/resources` has zero running animations and no element in `main` has opacity below 1.
- AC2: Given the stylesheet, then every rule that hides an element at the start of an animation sits inside `@supports (animation-timeline: view())` and `@media (prefers-reduced-motion: no-preference)`.
- AC3: Given the animations on `/resources`, then they animate only `transform`, `opacity` and `box-shadow`.
- AC4: Given the page loads at 390 and 1280 px, then layout shift is 0 (measured with `PerformanceObserver` for `layout-shift`).
- AC5 (negative): Given the built page, then it contains no `<animate>`, `<video>` or animation library (the existing test still passes).

## 6. Tests to write
`apps/site/e2e/resources.spec.ts` (AC1, AC4); `apps/site/test/build.test.mjs` extended (AC2, AC3, AC5 by reading the CSS).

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
- You want a motion library or JavaScript scroll listeners: stop; use CSS.

## 10. Rollback / undo note
`git revert` removes the stylesheet; nothing depends on it.

## 11. Out of scope
A new opening animation (that is `apps/site/ANIMATION.md`); motion in the app.
