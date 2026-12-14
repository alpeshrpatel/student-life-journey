# ADR-0035 — The website becomes a set of pages with one navigation

**TL;DR**
1. `apps/site` stops being one landing page plus Resources. It has a navigation bar: **Home, How it works, Destinations, City guides, Resources, Pricing**, and a **My plan** button into the app.
2. Home is new: a move-plan card whose example routes shuffle on departure-board tiles while a plane flies the arc, popular destinations with flags, feature cards with real screens, and a three-step teaser. The old landing page moves to `/how-it-works`, opened by the Landed animation.
3. Destinations is a dotted world map that zooms to a continent, with continent → country → city under it. City guides get a page per city. Pricing says free (ADR-0033).
4. Still a static Astro site with no client framework. Home and the new pages ship **no script**: the map zoom, the phone menu, the FAQ and the hero's Pause switch use radio buttons, checkboxes, `:has()` and `<details>`.
5. Founder decisions, 2026-12-05 ("We need to update the feel and main page… make it more like the MAP feel"; then "Add Resources to the nav, move the hero animation to How it works, cities and destinations that keep shuffling with a top-notch aeroplane, more and better images"). Reversal cost S: point `/` back at `how-it-works.astro`. Numbered 0035 because the start-flow PR (#42) took 0034.

| Field | Value |
|---|---|
| Status | Accepted (2026-12-05) |
| Deciders | Founder |
| Supersedes | S-R2-057's "one page" home layout (the page itself lives on at `/how-it-works`) |
| Related | ADR-0029 (landing page Worker), ADR-0031 (first-party scripts), ADR-0033 (open access), `docs/plan/site/WEBSITE_PLAN.md`, `docs/plan/site/FEATURES.md` |

## Context
The founder wants the public site to read as a one-stop shop for anyone moving cities or countries, not as a single student landing page, and to give each area room to grow in its own thread. The landing page already carried most of the product story; Resources already carried the city hubs. What was missing was a front door that shows the whole offer, a way to browse places, and a stable layout others can fill in.

## Decision
- **Routes:** `/` (Home), `/how-it-works`, `/destinations`, `/city-guides`, `/city-guides/<city>` (one per `cities.ts` entry), `/resources`, `/pricing` and `404`. `/world-dots.svg` is built from the same data as the map.
- **Navigation:** `content/site.ts` `nav` is the one list. The header renders it as a bar at 1024 px and wider and as a `<details>` menu below that. The current page is marked with `aria-current="page"`; a city guide marks City guides. The footer repeats the list.
- **Data, not markup:** features live in `content/feature-catalog.ts`, places in `content/destinations.ts`, words in `content/site.ts`. Each feature id has a section in `docs/plan/site/FEATURES.md`.
- **Map:** `scripts/make-world-dots.mjs` turns Natural Earth land (public domain, via `world-atlas`) into a 2.5° dot grid, written to `content/world-dots.ts` as one SVG path (about 15 KB). Destinations inlines it; Home uses `/world-dots.svg` as a CSS mask behind the hero card so its HTML stays inside the 80 KB budget.
- **Hero motion:** four example routes, five seconds each, in a twenty-second loop. Tiles flip with `rotateX`; the plane moves along the arc with two transforms (steady `translateX`, quadratic ease-out then ease-in `translateY`, which traces the same curve as the drawn quadratic arc) and a mask `scaleX` reveals the flown part. Pausing on hover and by the Pause switch (WCAG 2.2.2).
- **Images:** flags from `country-flag-icons` (MIT) copied to `public/flags/`; feature cards use real screens of the app and this site in `public/features/` (WebP, under 50 KB each).
- **Honesty rule unchanged:** a feature that has not shipped says "Coming soon" and links nowhere. `features.housing` in `landing.ts` is now `true`: the housing form, result, compare and move-in money screens are on `main`.

## Consequences
- Home was about 72 KB of the 80 KB budget (size limits removed by the founder, 2026-12-09). The full map must never be inlined on Home, and the Landed animation (about 33 KB) does not fit there with the rest.
- City guide pages credit their photo with a link to Wikimedia Commons, the only other site they link to; `build.test.mjs` allows exactly that.
- Only Resources and How it works (the Landed animation's hover replay) ship a script. Adding one means adding the page to `test/script-pages.json` (ADR-0031).
- Without `:has()` (old browsers) the Destinations page shows the whole world and every city, standing still. Nothing breaks.
- Amended 2026-12-10 (founder: zoom into a continent and show its cities, click a city to open its guide; hover-to-zoom was tried and dropped as not smooth, so continents zoom on click): Destinations joins `test/script-pages.json` with one first-party script, `scripts/destinations-map.ts`, under ADR-0031's rules. The script sets `data-view` and `data-card` on the page and fills one shared hover card from the pin's `data-*` (the card's photo loads on first use); CSS does the drawing, and the radio-plus-`:has()` zoom stays as the no-script fallback. Amended again the same day when the map grew to 203 cities: on touch screens pins ignore taps (a tap on a continent zooms it), and in the whole-world view only each country's main city and the guide cities can be pointed at.
- The example routes on Home are labelled "Example" and use made-up numbers; airport codes are labels, never a booking claim.
