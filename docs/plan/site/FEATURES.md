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

### destinations — Destinations map
- Status: **live**; made interactive 2026-12-10 (founder: "beautify the Destination map to be more interactive"). Where: `/destinations`, Home card and map teaser.
- Promise: "Pick a continent to zoom in, then click a city to open its guide."
- Shows: dotted world map on a soft sea with lines of latitude and longitude; each continent's land in its own token colour (`lib/continents.ts` splits the dots); pins (amber = guide, teal ring = guide coming); four popular routes (DEL→New York, BOM→London, SIN→Sydney, GRU→Toronto) flown once by planes on arcs (`lib/arc.ts`); continent chips that zoom the map and filter the list; country groups; city cards (photo cards for guides).
- Interaction (`scripts/destinations-map.ts`, the page's one script): click a continent's land or its chip and the map zooms to it, names its cities, filters the list and shows a badge (flags, city and guide counts, Whole world). Pointing alone never moves the map: hover-to-zoom was tried and removed the same day (founder: "doesn't look smooth"). Point at a city for a card with its photo (credited) or its flag, country and where it leads. Click a city to open its guide, or onboarding with the city filled in while it has none. Phones and touch: tap a continent to zoom, then tap a city, or use the badge's city chips under the map. Keyboard and screen readers use the chips and the list (the map is one picture).
- Without the script: the chips still zoom the map in CSS (`:has()`), and the list links work. Under reduced motion the zoom is instant, the planes stay parked and the routes show as dotted lines.
- Data: `content/destinations.ts` (39 cities in 6 continents, `flights`), `content/world-dots.ts`.
- Motion: continents rise in one by one, pins land and pulse three times, planes fly once (all home within 5 s), zoom eases over 700 ms, the city card scales in beside its pin, city cards rise on scroll; transforms and opacity only.
- Open questions: photos for the 27 cities without a guide or cover (the card shows the flag until then); which cities next; search box.
- Next step: hand off into the app's new start flow (country flags and city picker) when it ships, keeping `?to=`.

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
