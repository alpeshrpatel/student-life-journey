# Website plan: pages, navigation and how to grow it

Owner: founder (Amar). Decision record: [ADR-0035](../adr/ADR-0035-website-pages-and-navigation.md). Feature-by-feature detail: [FEATURES.md](FEATURES.md).

The website (`apps/site`, live at <https://slj-site.landed.workers.dev>) is the front door for anyone moving to a new city or country. The app (`apps/web`) is where their plan lives. The site explains, lets people browse places, and sends them into the app with one button, **My plan**.

## 1. Navigation

| Item | Route | What it is | Status |
|---|---|---|---|
| Home | `/` | The move-plan flight card on the dotted world map (the opening, with the h1), then the "From pin to porch" animation ([HOME_HERO.md](HOME_HERO.md), ADR-0037), popular destinations with flags, feature cards with credited city photos, three-step teaser | Built |
| How it works | `/how-it-works` | The Landed animation, then the old landing page: route line, steps, explore strip, journey, real cost, boundaries | Moved (this change) |
| Destinations | `/destinations`, `/destinations/<country>` | Dotted world map in continent colours with flown routes; click a continent to zoom in, point at a city for its photo card, click it to open its guide or its country page; a photo card per country (70 countries, 203 cities); one page per country with fetched numbers, official links and every city's universities ([DESTINATIONS.md](DESTINATIONS.md)) | Built (interactive and with country pages, 2026-12-10) |
| City guides | `/city-guides`, `/city-guides/<city>` | A card per city with a guide; one page per city with ready facts and reserved sections | Built (layout and first facts) |
| Pricing | `/pricing` | Free while we build; ready vs coming features; FAQ | Built (this change) |
| My plan | app `/signin` | Opens the app; guests go straight to onboarding (ADR-0033). City links use `/onboarding?to=<place>` | Button in the header |
| Resources | `/resources` | Every useful site, city hubs, shortlist | Unchanged; in the nav since round 2 |

Phones and tablets (below 1024 px) get the same links in a **Menu** disclosure next to **My plan**. No script.

## 2. Page layouts and their slots

Each page is built from data files, so a later thread can fill a slot without touching the layout.

| Page | Slot | Data | How to fill it |
|---|---|---|---|
| Home | Feature cards | `src/content/feature-catalog.ts` | Add or change an entry; write its section in FEATURES.md first. Flip `status` to `live` and add `href` only when it works in production |
| Home | "Pack light. Land ready." and its animation | `home` in `src/content/site.ts`, `src/content/hero.ts`, `src/components/hero/scene.ts` | One `home.title` entry per stamped word. Timing changes: run `test/hero-scene.test.mjs` and look at every beat frame ([HOME_HERO.md](HOME_HERO.md)) |
| Home | Move-plan card routes | `home.pass.routes` in `src/content/site.ts` | Four example routes, DEL → New York first; keep "Example" and made-up numbers. A new destination needs a flag in `public/flags/` and a photo: set `photo` and `photoQuery`, run `node --experimental-strip-types scripts/fetch-assets.mjs photos <id>`, and look at it |
| Home | Popular destinations | `popular` in `src/content/destinations.ts` | Country ids; each card opens onboarding with `?to=<Country>` |
| How it works | Landed animation | `src/components/animation/` | See `apps/site/ANIMATION.md` |
| Destinations | Continents, countries, cities, pins | `src/content/places/<continent>.ts` (read through `src/content/destinations.ts`) | Add a country or city with the builders there; set `guide` once its guide page exists. Numbers, link checks and photos come from three scripts: see [DESTINATIONS.md](DESTINATIONS.md) |
| City guide | At a glance (universities, transit, communities) | `src/content/cities.ts` | Already filled for 8 US cities |
| City guide | Neighbourhoods, What it costs, Your first week here | `guidesPage.guide.sections` in `src/content/site.ts` (reserved, "Coming soon") | Add per-city data to `cities.ts`, render it in `[city].astro`, drop that section's "Coming soon" |
| Pricing | Plan card, FAQ | `pricing` in `src/content/site.ts`, ready features from the catalog | Change words only with the founder |

## 3. Architecture

- Astro, static output. The only client framework is Preact, for the Home hero (ADR-0037); every other page ships no framework (S-R2-056). Tokens come from `apps/web/src/styles/tokens.css` (Tide Day). Fonts: Archivo, self-hosted.
- **Scripts only where listed** (`test/script-pages.json`). Home has one: the hero animation (ADR-0037). How it works keeps one for the Landed animation's hover replay (ADR-0031). Destinations has one for clicking continents and pointing at and opening cities (`scripts/destinations-map.ts`); without it the zoom is still a radio group plus `:has()`; the phone menu and the FAQ are `<details>`.
- **Motion:** opacity and transforms only. Load-in rises, scroll-driven reveals (`animation-timeline: view()`, behind `@supports`), hover lifts, pins that land and pulse three times. `site.css` switches every animation and transition off under reduced motion; the still page is complete.
- **Map:** `scripts/make-world-dots.mjs` → `src/content/world-dots.ts` (one SVG path, 2,467 dots). Pins are positioned by `src/lib/map.ts` `toGrid()`; continent zoom by `frame()`. Pins keep their size while the land scales.
- **Size:** no page size limits (founder, 2026-12-09: "the goal is to have functionality"). Home is about 90 KB, 27 KB gzipped (hero JS 27.4 KB raw). The full map is never inlined on Home: it uses `/world-dots.svg` as a mask.
- **Honesty:** everything said must be true in the shipped app (`11_GO_TO_MARKET.md` §3, §13). `test/site.test.mjs` checks that "Coming soon" features link nowhere and that the catalog agrees with `landing.ts` `features`.

## 4. Tests

| File | Covers |
|---|---|
| `test/site.test.mjs` | Navigation on every page and `aria-current`, feature cards, map data (unique ids, pins inside the map, guides exist), Destinations markup, city guide pages, Pricing, forbidden claims |
| `test/landing.test.mjs` | How it works (the old landing page) |
| `test/build.test.mjs` | Pages exist, budgets, no script except listed pages, only first-party assets, external links only on Resources and to Wikimedia Commons photo credits |
| `e2e/landing.spec.ts` | Every page at five sizes: no sideways scroll, 44 px targets, no serious axe findings; motion on How it works |
| `e2e/site.spec.ts` | Continent zoom by pointer and keyboard, guide links, phone menu, Home feature links |

Run: `pnpm --filter @slj/site test` (build + unit), `pnpm --filter @slj/site e2e`. The site e2e is not in CI yet.

## 5. Rollout, in threads

Each row is sized for one thread and one PR. Order is a recommendation.

| # | Work | Depends on | Notes |
|---|---|---|---|
| 1 | **This change:** navigation, Home, How it works move, Destinations, City guides layout, Pricing, docs | — | Ready-for-review PR |
| 2 | ~~City tiles and guides deep-link into onboarding~~ | PR 40 (merged) | Done in this change: `planFor()` in `src/lib/links.ts`. Cities without a guide link to `/onboarding?to=<City>, <Country>`; each guide's "Plan my move here" sends its `place` ("Phoenix, AZ"). When the app's new start flow lands, keep the `to` parameter or update `planFor()` |
| 3 | City guide: **What it costs** for the 8 US cities | Source and date for each number | Needs a "last checked" date per figure (spec D2); no invented prices |
| 4 | City guide: **Neighbourhoods** | Research per city | Plain facts, links go on Resources |
| 5 | City guide: **Your first week here** | Plan screen | Reuse the app's task ordering |
| 6 | More guides (Toronto, London, Sydney first) | Photo with a free licence, `cities.ts` entry | Set `guide` in `destinations.ts` |
| 7 | Home feature detail pages or anchors | FEATURES.md sections | Only for ready features |
| 8 | Brand question: header says "Student Life Journey", hero says "Landed" | Founder decision | One name across site and app |
| 9 | Run site e2e in CI | — | Two Resources e2e tests fail locally on stray favicon requests; check before wiring |

## 6. What the developer needs to do

1. Review the PR and the screenshots in it; merge when happy. Deploy is automatic on merge (`deploy.yml`, site job).
2. After merge, open <https://slj-site.landed.workers.dev>, click through the five nav items on a phone and a laptop, and pick a continent on Destinations.
3. Decide item 8 (brand name) when you are ready; nothing blocks on it.
