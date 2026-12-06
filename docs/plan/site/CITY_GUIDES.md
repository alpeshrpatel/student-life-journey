# City guides

One interactive guide per city under `/city-guides/<city>`. Built 2026-12-06 (no-story).

## Shape
- Words live in `apps/site/src/content/site.ts` (`guidesPage.guide`). Facts live in one typed file per city: `apps/site/src/content/guides/<city id>.ts` (type `CityGuide` in `types.ts`).
- Sections (tabs, no script): Getting around, Food, Community, Neighbourhoods, Essentials. Food and Neighbourhoods have filter chips. Cards open and close. Tabs and filters are radios read with `:has()`; a browser without `:has()` shows every section.
- Styles: `apps/site/src/styles/guide.css`, tokens only, so the Wayfarer theme (PR 45) restyles it with no change. Motion is opacity and transform and stops under reduced motion.

## Add a city
1. Add it to `cities.ts` (and the destinations map).
2. Copy a guide file, fill it in, set `checked` to today, register it in `guides/index.ts`.
3. `pnpm --filter site test` and `node scripts/check-links.mjs`.

## Content rules
- Every link is a public page we opened (or found in the publisher's own search listing). Never invent a link.
- No WhatsApp or Telegram invite links unless a person can show us it is real, open to new people and still live. A test fails the build on `chat.whatsapp.com` or `t.me`. Until then each city shows a "Group submissions open soon" slot.
- Michelin: link to the official `guide.michelin.com` city, starred and Bib Gourmand pages. We do not copy restaurant names, because stars change every year. Michelin answers scripts with HTTP 202, so those links are checked by hand: open them when you re-check a guide.
- No rents or prices without a source and a date (the Costs slot stays "Coming soon").
- Re-check every guide at least each autumn: run `node apps/site/scripts/check-links.mjs`, open the Michelin links, bump `checked`.
