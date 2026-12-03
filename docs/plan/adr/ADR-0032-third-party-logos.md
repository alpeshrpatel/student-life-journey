# ADR-0032 — Other companies' icons on the Resources page

**TL;DR**
1. Each site is labelled with its own touch icon or favicon, fetched once and committed. No licence is claimed.
2. The founder chose this on 2026-12-03 knowing that permission is unclear for many brands.
3. A site that refuses automated requests gets a lettermark.
4. No hotlinking, recolouring, endorsement claim or paid placement.
5. Reversal cost S: delete the files and every tile becomes a lettermark.

| Field | Value |
|---|---|
| Status | Proposed (2026-12-03). **Not complete: the removal contact is missing** |
| Deciders | Founder |
| Related | S-R2-064, S-R2-065, `apps/site/public/logos/LICENSES.md` |

## Allowed sources
1. The site's own touch icon or favicon (`scripts/fetch-assets.mjs`).
2. Where the site refuses that request: the brand's mark from Simple Icons (icon data CC0-1.0), in the brand's own colour (`scripts/brand-icons.mjs`, added 2026-12-03 for Yelp, Tripadvisor, Expedia, Uber, Indeed and Glassdoor). The mark is still the owner's trademark.
3. Subreddits show Reddit's own icon. City photos are separate: Wikimedia Commons only, under CC0, public domain, CC BY or CC BY-SA, credited on the page.

## Display rules
A small label beside the link, in the owner's colours, never larger than our own mark. The page says we are not affiliated with these companies and are not paid for the links. No placement depends on payment or partnership.

## Removal contact and timing
**To be supplied by the founder:** a public contact address. Proposed timing: removed within two working days of a request.

## Exceptions
None listed yet. A brand that asks is removed and added here.
