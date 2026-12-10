# ADR-0031 — First-party scripts on listed site pages

**TL;DR**
1. A page on the landing site may ship JavaScript only if it is listed in `apps/site/test/script-pages.json`.
2. Scripts are files on the same host. The Content-Security-Policy keeps `script-src 'self'`: no inline script.
3. No third-party script, analytics, tag manager or framework.
4. Every script is an enhancement: with scripts off the page still shows all its content, and no dead control.
5. Reversal cost S.

| Field | Value |
|---|---|
| Status | Proposed (2026-12-03); accepted when the founder merges it |
| Deciders | Founder |
| Related | ADR-0029, S-R2-063, S-R2-058 |

## Context
The site shipped no script (S-R2-056, S-R2-057). Search, a saved list and city selection on `/resources` need some.

## Decision
- Allowed pages: `resources/index.html`. S-R2-058 adds the home page when its form lands.
- ~~Scripts on one page total at most 30 KB uncompressed.~~ Removed 2026-12-09: the founder dropped every page size limit.
- The build test fails on a script on any other page, from another host, or written inline.

## Consequences
The home page and the 404 page still ship no script. Scripts stay out of the HTML because `assetsInlineLimit` is 0.
