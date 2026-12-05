# ADR-0034 — The website becomes a set of pages with one navigation

**TL;DR**
1. `apps/site` stops being one landing page plus Resources. It has a navigation bar: **Home, How it works, Destinations, City guides, Pricing**, and a **My plan** button into the app.
2. Home is new: the opening animation, the promise, a grid of features (ready and coming) and a world map teaser. The old landing page moves, unchanged, to `/how-it-works`.
3. Destinations is a dotted world map that zooms to a continent, with continent → country → city under it. City guides get a page per city. Pricing says free (ADR-0033).
4. Still a static Astro site with no client framework. The new pages ship **no script**: the map zoom, the phone menu and the FAQ use radio buttons, `:has()` and `<details>`.
5. Founder decision, 2026-12-05 ("We need to update the feel and main page… make it more like the MAP feel"). Reversal cost S: point `/` back at `how-it-works.astro`.

| Field | Value |
|---|---|
| Status | Accepted (2026-12-05) |
| Deciders | Founder |
| Supersedes | S-R2-057's "one page" home layout (the page itself lives on at `/how-it-works`) |
| Related | ADR-0029 (landing page Worker), ADR-0031 (first-party scripts), ADR-0033 (open access), `docs/plan/site/WEBSITE_PLAN.md`, `docs/plan/site/FEATURES.md` |

## Context
The founder wants the public site to read as a one-stop shop for anyone moving cities or countries, not as a single student landing page, and to give each area room to grow in its own thread. The landing page already carried most of the product story; Resources already carried the city hubs. What was missing was a front door that shows the whole offer, a way to browse places, and a stable layout others can fill in.

## Decision
- **Routes:** `/` (Home), `/how-it-works`, `/destinations`, `/city-guides`, `/city-guides/<city>` (one per `cities.ts` entry), `/pricing`, plus the existing `/resources` and `404`. `/world-dots.svg` is built from the same data as the map.
- **Navigation:** `content/site.ts` `nav` is the one list. The header renders it as a bar at 1024 px and wider and as a `<details>` menu below that. The current page is marked with `aria-current="page"`; a city guide marks City guides. The footer repeats the list plus Resources.
- **Data, not markup:** features live in `content/feature-catalog.ts`, places in `content/destinations.ts`, words in `content/site.ts`. Each feature id has a section in `docs/plan/site/FEATURES.md`.
- **Map:** `scripts/make-world-dots.mjs` turns Natural Earth land (public domain, via `world-atlas`) into a 2.5° dot grid, written to `content/world-dots.ts` as one SVG path (about 15 KB). Destinations inlines it; Home uses `/world-dots.svg` as a CSS mask so its HTML stays inside the 80 KB budget.
- **Honesty rule unchanged:** a feature that has not shipped says "Coming soon" and links nowhere. `features.housing` in `landing.ts` is now `true`: the housing form, result, compare and move-in money screens are on `main`.

## Consequences
- Home is about 73 KB of the 80 KB budget (HTML 41 KB, CSS 32 KB). The full map must never be inlined on Home.
- City guide pages credit their photo with a link to Wikimedia Commons, the only other site they link to; `build.test.mjs` allows exactly that.
- Pages besides Home and Resources ship no script. Adding one means adding the page to `test/script-pages.json` (ADR-0031).
- Without `:has()` (old browsers) the Destinations page shows the whole world and every city, standing still. Nothing breaks.
- The opening animation's "Start my plan" link and the Home intro now both lead into the app; How it works keeps its two.
