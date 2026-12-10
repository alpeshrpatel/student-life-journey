# Destinations

The public site's atlas: a dotted world map, a card for every country, and one page per country with real numbers, the government's own pages, and every city with its universities. Built 2026-12-10 (no-story; founder: "Work on more destinations data and add official links where you are fetching the data. Try to add as many as possible").

- `/destinations`: continent chips zoom the map; every country is a photo card; each city is a chip (a city with a guide is amber and opens its guide).
- `/destinations/<country>`: cover photo with four rolling numbers, "The numbers" (each tile names its year and links to its publisher), "Straight from the source" (government, visas, study, statistics), "Cities in …" (photo, universities, the city's own website, a link to plan a move) and "More in <continent>".
- Home's popular-destination cards and the City guides page's "More cities on the way" strip use the same photos.
- The app's onboarding list (`apps/web/src/screens/onboarding/destinations.ts`, 12 tiles) is **not** changed: a city or country from the site already works there, because `planFor("City, Country")` sends the name to `/onboarding?to=…`, which accepts any place name.

## Where things live

| What | File |
| --- | --- |
| Countries and cities, with official links | `apps/site/src/content/places/<continent>.ts` (six files; types and builders in `places/types.ts`) |
| The list the pages read | `apps/site/src/content/destinations.ts` (continents, `popular`, `allCountries`, `allPlaces`) |
| Fetched numbers | `apps/site/src/content/destination-facts.json` (written by `scripts/fetch-destination-facts.mjs`) |
| Where each number is published | `apps/site/src/lib/destination-facts.ts` (`sources`) |
| Link check results | `apps/site/src/content/destination-link-status.json` (written by `scripts/check-destination-links.mjs`) |
| Photos and credits | `apps/site/public/destinations/{countries,cities}/<id>.webp`, `src/content/destination-photo-credits.json` (written by `scripts/fetch-destination-photos.mjs`) |
| Flags | `apps/site/public/flags/<code>.svg` (country-flag-icons 3x2, MIT) |
| Words | `apps/site/src/content/site.ts` (`destinationsPage`, `countryPage`) |
| Pages | `src/pages/destinations/index.astro`, `src/pages/destinations/[country].astro`, `src/components/destinations/country-card.astro`, `src/components/world-map.astro` |
| Tests | `test/destinations.test.mjs` (data and built pages), `test/site.test.mjs` (hub, pins, Home cards) |

## The numbers: what we fetch and from whom

Run `node --experimental-strip-types apps/site/scripts/fetch-destination-facts.mjs` about once a year (the sources publish annually). Nothing is typed by hand.

| Number | Source | Series |
| --- | --- | --- |
| Population | World Bank Open Data (CC BY 4.0) | `SP.POP.TOTL` |
| Born abroad (share of residents) | UN DESA through the World Bank | `SM.POP.TOTL.ZS` |
| Unemployment, youth unemployment | ILO through the World Bank | `SL.UEM.TOTL.ZS`, `SL.UEM.1524.ZS` |
| Income per person (PPP, current international $) | World Bank | `NY.GDP.PCAP.PP.CD` |
| Everyday prices compared with the US (US = 100) | World Bank, computed here | `PA.NUS.PRVT.PP` divided by `PA.NUS.FCRF`, the latest year both exist; the US is 1 |
| International students, their share, students from India | UNESCO Institute for Statistics | indicators `26637`, `MSEP.5T8`, `26533` |
| Capital, currency name | World Bank country list, ISO 4217 (SIX Group, maintenance agency) | `country` endpoint, `list-one.xml` |

Each tile shows the **year the publisher gives**, not the year we fetched. A tile is left out when the publisher has no number for that country (Nigeria and Nepal have no UNESCO student count; Hong Kong has no capital). The prices tile is a country-wide average, so big-city rent is higher; the page says so.

Each tile links to its publisher: the World Bank's own indicator page for that country (`https://data.worldbank.org/indicator/<series>?locations=<ISO2>`), the UNESCO data browser, or the SIX ISO 4217 page. Those World Bank pages refuse automated requests (403), so the link checker cannot open them; the pattern was confirmed against the World Bank's own search listing.

The CIA World Factbook was retired in 2026 and now redirects to a farewell story: do not use it.

## Official links

Every country has a government portal, an immigration or visa authority, a national statistics office and, where one exists, an official "study in" portal. Every city has its own government website where one is easy to find, and every city lists its universities with their own websites (203 cities, 349 universities).

Rules (same as the city guides, `docs/plan/site/CITY_GUIDES.md`):
- Link only to a page we opened, or found in the publisher's own search listing. Never invent a URL.
- Official means a government, a public agency or the institution itself. No agents, no blogs, no forums, no invite links to WhatsApp or Telegram groups.
- The page gives no visa or legal advice: it links to the authority and says rules change.
- Run `node --experimental-strip-types apps/site/scripts/check-destination-links.mjs` after any change to a link (`--only=germany,france` for some countries, `--missing` to retry only the links the status file lacks). It opens every link with its own user agent (`slj-link-check`), never a browser's. Verdicts: **ok** (opened), **blocked** (the site answers 403, 412, a bot challenge or a timeout: the site is real, the check is refused; the page says so in plain words), and **broken** (404 and the like: the link is removed from the data or replaced, and the checker prints it).
- `test/destinations.test.mjs` fails when a link in the data is not in the status file or is not ok or blocked, so a new link cannot ship unchecked.

### Open by hand

The checker cannot open the blocked links. Open each once in a browser and fix any that has moved (the list is in the status file: every entry whose value is `blocked`).

## Photos (hard rule, CLAUDE.md, Images)

Every country and every city without a guide has a real photo from Wikimedia Commons (CC0, public domain, CC BY or CC BY-SA), committed under `public/destinations`, with its credit on the page. A city with a guide shows its guide cover.

- `node --experimental-strip-types apps/site/scripts/fetch-destination-photos.mjs [--only=cities/lyon,countries/japan] [--redo]` picks the lead picture of the place's Wikipedia article when it is a free, wide photo, and otherwise the best result of a Commons search; it never reuses a file.
- **Look at every photo.** `node apps/site/scripts/contact-sheet.mjs apps/site/public/destinations/cities /tmp/sheets 12` makes labelled sheets. When a photo does not show the place, set `wiki` (the Wikipedia article), `shot` (a Commons search) on the city or `view` on the country in `places/*.ts` and fetch it again with `--only`.
- `--credits` re-reads every credited file's author and licence from Commons and tidies the author line (first author only, no file names).
- Photos stay `alt=""` with a visible credit.

## Add a country or a city

1. Add it to `places/<continent>.ts` with the `country(...)` and `city(...)` builders: ISO 3166-1 alpha-2 code (lower case), name, ISO 4217 currency, a `view` for the photo, its official links, and cities with coordinates rounded to 0.1 degrees, a `site`, and `unis` as `[name, url]` pairs. A city id is its slug unless it clashes (`singapore-city`, `washington-dc`).
2. Copy the flag from `country-flag-icons/3x2/<CODE>.svg` to `public/flags/<code>.svg`.
3. Run the three scripts (`fetch-destination-facts`, `check-destination-links`, `fetch-destination-photos`), look at the photos, then `pnpm --filter @slj/site test`.
4. A country's first city is its "major" pin: it keeps its name on the map when a continent is zoomed, so put the city people have heard of first.

## Not included, on purpose

- Russia, Belarus and Ukraine, Israel and Palestine, and Taiwan: sources and sanctions make a neutral page hard, and the World Bank or UNESCO carries no usable numbers for some of them. A founder decision is needed before adding any (see the Progress Log).
- Countries with no official English-language page for visas or study that we could open.

## Decisions

- The Wayfarer theme (PR 45) was closed unmerged, so these pages use the Tide tokens and no colour of their own.
- Motion is opacity and transforms only and stops under reduced motion: odometer digits, scroll-driven reveals behind `@supports (animation-timeline: view())`, a light sweep on hover. The page ships no script.
- No page size limits (founder, 2026-12-09).
