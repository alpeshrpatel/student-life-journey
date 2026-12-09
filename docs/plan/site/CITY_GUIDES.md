# City guides

One guide per city under `/city-guides/<city>`. Built 2026-12-06 (no-story); rebuilt 2026-12-09 as one common layout that every city follows (founder's brief: "act as a complete city guide for internationals, so people don't have to go anywhere to decide").

## The common layout (same order on every city)
A city only supplies data; `apps/site/src/components/guide/city-guide.astro` and `pages/city-guides/[city].astro` decide the layout.

| # | Chapter (`id`) | What it shows | Data |
|---|---|---|---|
| | Cover | City photo that settles in (5 s), tagline, badges, four rolling numbers (1-bed rent, population, July high, minimum wage) | `profile.tagline`, `badges`, numbers below |
| | Chapter rail | Sticky row of links to every chapter | `site.ts` `chapters` |
| 01 | `decide` | Great fit if / Think twice if, universities, transit, Reddit | `profile.fit`, `cities.ts` |
| 02 | `meet` | Time zone, airports, districts, nickname; 12-month temperature chart; snow and rain; what to pack (worked out from the normals) | `profile.facts`, `profile.climate` |
| 03 | `money` | HUD rents (studio, 1, 2 bed) as growing bars; sales tax, state income tax, minimum wage; link into the app's plan | `profile.rent`, `salesTax`, `incomeTax`, `minWage` |
| 04 | `hoods` | Neighbourhood photo cards that swipe sideways, with trait filters | `hoods` |
| 05 | `transit` | Systems, line colours, passes, apps | `transit` |
| 06 | `careers` | International offices, big industries and employers, job boards, OPT/CPT and the H-1B Employer Data Hub | `community.offices`, `profile.careers`, `usCareers` |
| 07 | `rules` | Local rules with official sources (broker fees, renter rights, cannabis, recycling, local quirks), plus US-wide rules | `profile.rules`, `usRules` |
| 08 | `food` | Food areas by budget, Yelp searches by cuisine, "taste of home" grocery searches, Michelin | `food`, `site.ts` `cuisines` and `groceries` |
| 09 | `people` | Reddit, Facebook group searches, Meetup, the group submission slot | `cities.ts`, `community.meetupUrl` |
| 10 | `news` | Local newspaper, public radio and TV; official city and transit accounts on Instagram, YouTube, Facebook, X, TikTok | `profile.news`, `profile.channels` |
| 11 | `safety` | 911, 311 and alerts, city and US paperwork pages | `profile.safety`, `essentials`, `usEssentials` |
| 12 | `first-week` | Five things for the first week and the plan button | `profile.firstWeek` |
| | Finale | The Resources loop from How it works (`components/explore.astro`), then the other cities as photo tiles | |

- Words live in `apps/site/src/content/site.ts` (`guidesPage.guide`). Facts live in one typed file per city: `apps/site/src/content/guides/<city id>.ts` (type `CityGuide`, with its `profile`, in `types.ts`).
- No script. Filters are radios read with `:has()`. Styles: `apps/site/src/styles/guide.css`, tokens only.
- Motion (opacity and transform only, nothing under reduced motion): cover photo settles once, odometer digits roll, chapters and cards rise as they scroll in, banner photos drift (parallax), temperature and rent bars grow, rule cards unfold, first-week ticks pop. Scroll-linked motion needs `animation-timeline: view()`; other browsers show everything still, and the bars grow once on load.
- `test/guides.test.mjs` fails a guide that misses a chapter, has chapters out of order, misses a number's source, or has a card or chapter banner without a photo.

## Where the numbers come from
- Rent: HUD Fair Market Rents (FY2027; Los Angeles FY2026 because HUD's FY2027 page for it would not load here). Metro figure where HUD publishes one (New York, Boston, San Francisco, Los Angeles); where HUD uses Small Area FMRs (Chicago, Seattle, Dallas, Phoenix) the ZIP code next to the main campus, named on the page. A typical rent for a modest home, not a quote.
- Climate: NOAA 1991-2020 monthly normals (NCEI data service), one airport or downtown station per city, named on the page.
- Population: US Census 2020 count for the city itself.
- Sales tax, income tax, minimum wage: the state or city office that sets them, as of the `checked` date. These change every year (minimum wages each January or July): re-check them first.

## Add a city
1. Add it to `cities.ts` (and the destinations map).
2. Copy a guide file, fill it in, set `checked` to today, register it in `guides/index.ts`.
3. `pnpm --filter site test` and `node scripts/check-links.mjs`.

## Content rules
- Every link is a public page we opened (or found in the publisher's own search listing). Never invent a link.
- No WhatsApp or Telegram invite links unless a person can show us it is real, open to new people and still live. A test fails the build on `chat.whatsapp.com` or `t.me`. Until then each city shows a "Group submissions open soon" slot.
- Michelin: link to the official `guide.michelin.com` city, starred and Bib Gourmand pages. We do not copy restaurant names, because stars change every year. Michelin answers scripts with HTTP 202, so those links are checked by hand: open them when you re-check a guide.
- No rents or prices without a source and a date beside them. No made-up scores ("nightlife 8/10"): only sourced numbers.
- Official accounts come from the office's own website (its footer or social media page), never from a search.
- Re-check every guide at least each autumn: run `node apps/site/scripts/check-links.mjs`, open the Michelin links, bump `checked`.

## Photos (hard rule, founder 2026-12-08)
- Every card (transit system, food area, campus office, neighbourhood) has a photo. The card list comes from `photoSlots()` in `content/guides/photo-slots.ts`; `test/guides.test.mjs` fails a card without one.
- `node apps/site/scripts/fetch-guide-photos.mjs [city-id]` fetches them from Wikimedia Commons (CC0, public domain, CC BY, CC BY-SA only), writes `public/guides/<city>/<slot>.webp` (640 x 400) and the credits to `content/guides/photo-credits.json`. The page shows the credit under each photo.
- A card's `photoQuery` picks the photo: `cat:<Commons category name>` takes a file from that category (and its first sub-categories), anything else is a text search that must share a word with the photo's title or description. Delete the card's entry in `photo-credits.json` (and its file), fix the query, run the script again.
- Chapter banners (`banner-<chapter>` slots, queries in `profile.banners`) are fetched at 1280 px and kept at 1200 x 520. Commons only serves thumbnails at its standard widths (960, 1280, ...): any other width returns HTTP 400.
- Always look at the result before committing: the first automatic run put a capybara in Jamaica Plain, and the 2026-12-09 banner run put Mono Lake in Los Angeles and a bride on the Chicago Riverwalk.
- Platform marks beside official accounts are in `public/platforms/` (`scripts/platform-icons.mjs`, Simple Icons), apart from `public/logos/`, which holds only Resources sites.
