---
name: resources-page
description: Add or change sites, city hubs, icons or photos on the public Resources page (apps/site), or review it before merge. Use for any work on /resources.
---

# Resources page

For visual changes, load the `frontend-design` skill too. The page uses the app's tokens only.

## Where things live
| Change | File |
| --- | --- |
| A site, a group, a need, page copy | `apps/site/src/content/resources.ts` |
| A city hub | `apps/site/src/content/cities.ts` |
| Icons | `apps/site/public/logos/` (table: `LICENSES.md`, rules: ADR-0032) |
| City photos and credits | `apps/site/public/cities/`, `src/content/photo-credits.json` |
| Behaviour | `apps/site/src/scripts/` (rules: ADR-0031) |

## Adding a site
1. Add one line to `sites` with a factual description. Never "best", "top" or "popular".
2. Government topics (visa, tax) link to the official page.
3. `cd apps/site && node scripts/fetch-assets.mjs icons`, then look at the diff. If the site refuses, add it to `scripts/brand-icons.mjs` when Simple Icons has it; otherwise it keeps a lettermark.
4. Do not list single Facebook or WhatsApp groups: nobody can check who runs them. Link a search or an official page.

## Adding a city
Add it to `cities.ts`, run `node scripts/fetch-assets.mjs photos`, and **look at the photo** before committing (no memorials, no black and white, no dull weather). The script rewrites every photo, so check them all. Open each subreddit by hand: Reddit refuses automated checks.

## Motion rules
- Anything that moves on its own (tips ticker, city slideshow, site rows, home photos and logo rows) stops on hover or focus and never moves under reduced motion. No Pause buttons: the founder chose hover-to-stop on 2026-12-03, accepting that touch users cannot pause (WCAG 2.2.2).
- Each group is one row of cards that drifts slowly; the mouse wheel scrolls a hovered row. When a group outgrows its row it gets its own page (future scope).
- Follow the `accessible-animation`, `60fps-animation` and `micro-interaction` skills in `.claude/skills/` (see `THIRD_PARTY.md`).
- Scroll effects are CSS `animation-timeline: view()` inside `@media (prefers-reduced-motion: no-preference)` and `@supports`; the un-animated page is the finished page.
- Animate only opacity, translate, scale and rotate. The home page ships no script: use CSS (for example a checkbox for Pause).
- Size limits: home 80 KB, Resources 130 KB of HTML, CSS and JS (founder, 2026-12-03). Do not raise them without the founder.

## Review before merge
- `pnpm --filter @slj/site typecheck && pnpm --filter @slj/site test && pnpm --filter @slj/site e2e`
- `pnpm --filter @slj/site check-links`
- Look at 390 px and 1280 px. Tab through: search, chips, a city tile, a save button.
- Reduced motion: nothing moves, nothing is faded. Scripts off: every city and site is there.
