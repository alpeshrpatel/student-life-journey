# ADR-0029 — The landing page is its own Worker

**TL;DR**
1. The public landing page is `apps/site`, a static Astro site deployed as a second Worker, `slj-site`.
2. It starts on a `workers.dev` address; the custom domain (S-R2-028, S-R2-029) is no longer a precondition.
3. It has no script, no bindings, no database and no secrets, and shares only the design tokens with the app.
4. It deploys from `main` after the app, and only when the repository variable `DEPLOY_SITE` is `true`.
5. Reversal cost S.

| Field | Value |
|---|---|
| Status | Accepted (2026-12-01) |
| Deciders | Founder |
| Amends | ADR-0028 decision 1 ("one Worker"): there is still one app Worker and one database, plus this static Worker |
| Related | ADR-0012, ADR-0020, ADR-0028, S-R2-056, S-R2-057, S-R2-058 |

## Context

A visitor to the app's address landed straight on sign-in: nothing said what the product does. The plan already had a static site for this (`03_ARCHITECTURE.md` §2), scheduled in R2 behind buying a domain. The founder asked for the page now, with the whole landing page in a separate Worker.

## Decision

1. Build `apps/site` as planned (Astro, static output) and deploy it as Worker `slj-site` with static assets only (`apps/site/wrangler.jsonc`). One deployed environment, as for the app.
2. Design "Tide Day": the app's light tokens, read at build time from `apps/web/src/styles/tokens.css`. No `packages/ui-tokens` move for now.
3. Self-host the Archivo variable font (width axis, about 90 KB for Latin), as the app does with its weight-only cut. (Update 2026-12-09: the founder removed every page size limit.) The 60 KB page budget covered HTML, CSS and JavaScript; the font has its own limit of 100 KB.
4. The deploy job `site` in `.github/workflows/deploy.yml` runs after the app's job and is off until `DEPLOY_SITE` is `true`, so merging does not publish the page by accident.
5. Sections that describe features not yet built are labelled "Coming soon", say "We're building this" and link nowhere (`features` in `apps/site/src/content/landing.ts`). Changed 2026-12-01 at the founder's request; they were first hidden.
6. Links into the app go to `/signin`. The app's `/` keeps redirecting to `/dashboard` until the site is live; sending signed-out visitors to the site is a follow-up story.

## Alternatives considered

| Option | Why not |
|---|---|
| Serve the page from the web app at `/` | Weak for search (single-page app), adds to a bundle already over its budget, and ties page changes to app releases |
| Wait for the custom domain | Delays the page for a purchase it does not technically need |

## Consequences

**Good:** the page releases and rolls back on its own; no script reaches visitors; the app is untouched.

**Bad:** two addresses until the domain exists; a second Worker to watch; the app's `/` still shows sign-in to signed-out visitors until the follow-up.

## Reversal cost

S: delete the Worker and `apps/site`, and remove the deploy job.
