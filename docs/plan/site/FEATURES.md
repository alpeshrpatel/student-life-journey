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
- Status: **live** (this change). Where: `/destinations`, Home card and map teaser.
- Promise: "Zoom from a continent to a country to a city, and open its guide."
- Shows: dotted world map, pins (amber = guide, teal ring = guide coming), continent chips that zoom the map and filter the list, country groups, city cards (photo cards for guides).
- Data: `content/destinations.ts` (31 cities in 6 continents), `content/world-dots.ts`.
- Motion: pins land one by one, pulse three times; zoom eases over 700 ms; city cards rise on scroll; pointing at a city lifts its pin and shows its name.
- Links: a guide city opens its guide; any other city opens onboarding with the city filled in (`/onboarding?to=London, United Kingdom`).
- Open questions: which cities next; search box (would need a script); flags per country once the app's picker settles on a set.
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
