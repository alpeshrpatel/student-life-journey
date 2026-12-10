# Website features

One section per feature the website shows. The `id` matches `apps/site/src/content/feature-catalog.ts` (Home cards and Pricing) or names a page area. Work each one out here first, in its own thread, then build it. Plan and architecture: [WEBSITE_PLAN.md](WEBSITE_PLAN.md).

**Rules for every feature**
- Say only what works in production today. Until then the card says "Coming soon" and links nowhere (`11_GO_TO_MARKET.md` §3, §13).
- Tide tokens, Archivo, opacity and transform motion only, still under reduced motion. No new script on a page without ADR-0031's list.
- A feature that becomes a product change gets a story in `docs/plan/stories/` when the founder asks for one.

**Template** (copy for a new feature)

```
## <id> — <title>
- Status: live | soon            - Where: Home card / page / app screen
- Promise (one sentence, as shown):
- Who it helps and when:
- What it shows (fields, states, empty and error):
- Data and source (with a "last checked" date where it is a fact about a place):
- Links: where the card or page leads
- Motion:
- Open questions:
- Next step:
```

---

## Features on Home and Pricing

### destinations — Destinations atlas
- Status: **live**; made interactive 2026-12-10 (founder: "beautify the Destination map to be more interactive") and grown to 70 countries and 203 cities the same day (founder: "work on more destinations data and add official links where you are fetching the data"). Where: `/destinations`, `/destinations/<country>`, Home card and map teaser. Everything about the data, the scripts and the rules: [DESTINATIONS.md](DESTINATIONS.md).
- Promise: "Pick a continent to zoom in, point at a city to see it, then open a country: real numbers, official links, universities and a photo of the place."
- Shows: dotted world map on a soft sea with lines of latitude and longitude; each continent's land in its own token colour (`lib/continents.ts` splits the dots); a pin for every city (amber = guide, teal ring = country page; a country's main city and the guide cities are full size, the rest smaller); four popular routes (DEL→New York, BOM→London, SIN→Sydney, GRU→Toronto) flown once by planes on arcs (`lib/arc.ts`); continent chips that zoom the map and filter the list; a tally of countries, cities and universities; a photo card per country with a chip for each of its cities; one page per country (numbers with their publisher, official links, cities with universities).
- Interaction (`scripts/destinations-map.ts`, the page's one script): click a continent's land or its chip and the map zooms to it, names each country's main city (continents with up to 12 countries) and filters the list, with a badge (flags, counts, Whole world). Pointing alone never moves the map: hover-to-zoom was tried and removed the same day (founder: "doesn't look smooth"). Point at a city for one shared card with its photo (credited), flag, country and where it leads. Click a city to open its guide, or its place on its country page while it has none. In the whole-world view only each country's main city and the guide cities can be pointed at; the rest wait for the zoom. Touch screens cannot pick one pin out of a crowd, so a tap anywhere on a continent zooms it and the country cards are the way in. Keyboard and screen readers use the chips and the list (the map is one picture).
- Without the script: the chips still zoom the map in CSS (`:has()`), and the list links work. Under reduced motion the zoom is instant, the planes stay parked and the routes show as dotted lines.
- Data: `content/places/<continent>.ts` read through `content/destinations.ts` (70 countries, 203 cities, 349 universities, `flights`), `content/destination-facts.json`, `content/destination-link-status.json`, `content/destination-photo-credits.json`, `content/world-dots.ts`.
- Motion: continents rise in one by one, pins land and the main and guide pins pulse three times, planes fly once (all home within 5 s), zoom eases over 700 ms, the city card scales in beside its pin, country cards rise on scroll, numbers on country pages roll into place; transforms and opacity only.
- Open questions: which countries next; the countries left out on purpose (see PROGRESS_LOG); extend the app's own 12 destination tiles to the atlas; a search box.
- Next step: hand off into the app's start flow (country flags and city picker) keeping `?to=`.

### city-guides — City guides
- Status: **live** for 8 US cities (Phoenix, New York, Boston, Bay Area, Los Angeles, Chicago, Dallas, Seattle). Where: `/city-guides`, `/city-guides/<city>`.
- Promise: "Universities, transit and communities for eight US cities."
- Shows today: cover photo with credit, At a glance (universities, transit operator, subreddits), link to that city on Resources, three reserved sections, "Plan my move here", other guides.
- Reserved sections (each has its own anchor): `#neighbourhoods`, `#costs`, `#first-week`. Each needs its own write-up below before it is built.
- Next step: What it costs (plan row 3).

### countdown-tasks — Countdown and next steps
- Status: **live** in the app (dashboard countdown, priority list, tasks screen). Where: Home card → app.
- Promise: "Days until you land, and the tasks that matter first."
- Open questions: a screenshot or short loop of the dashboard on Home.

### housing-cost — Housing cost check
- Status: **live** in the app (housing form, result, compare, cash before day 30). `features.housing` in `landing.ts` was flipped with this change, so How it works now links to it too.
- Promise: "Monthly cost and move-in cash for a place, checked against your budget."

### resources — Every useful site
- Status: **live**. Where: `/resources`, Home card, footer, each city guide.
- Promise: "Homes, flights, groups and jobs, gathered on one free page."

### plan-phases — Before you leave to first week
- Status: **soon**. The app's `/plan` screen is still a placeholder. Flip `features.plan` in `landing.ts` and this entry together when it ships.
- Promise (when live): "An ordered list for before you fly, your first 24 hours and your first week."

### places — Places near your new home
- Status: **soon**. The Places screen exists but shows demo data until the Geoapify key is set (S-R1-026).
- Promise (when live): "Groceries, clinics, banks and transit around the address you move to."

### documents — Documents and first 90 days
- Status: **soon**. Domain support merged (documents tasks, 30/60/90 milestones); check the screens before flipping.
- Promise (when live): "What to keep with you, and what to finish by day 30, 60 and 90."

### ask — Ask about your move
- Status: **soon**. The concierge waits on the Worker CPU trial (S-R0-043).
- Promise (when live): "Questions answered from your own plan, in plain words."

---

## Page areas

### nav — Navigation
- Home, How it works, Destinations, City guides, Resources, Pricing; **My plan** opens the app. Below 1024 px: a Menu disclosure. Current page underlined and `aria-current`.
- Open question: brand name in the header ("Student Life Journey") vs the hero ("Landed").

### pricing — Pricing page
- Free while we build (ADR-0033). Lists ready features, then coming ones. FAQ in `<details>`.
- Rule: no price other than $0 appears until the founder sets one.

### home-hero — Home hero
- "Your whole move, in one plan." with **Begin your plan** and **Explore destinations**, beside a move-plan card: departure-board codes flip between four example routes every five seconds (BOM→PHX, YVR→SYD, DEL→LHR, SIN→BER), a plane flies the arc and lands with a pulse, tasks tick off. Hover or Pause stops it; reduced motion shows the first route standing still.
- Popular destinations under it: twelve countries with flags, each opening onboarding with the country filled in.
- The Landed animation moved to How it works (founder, 2026-12-05).
