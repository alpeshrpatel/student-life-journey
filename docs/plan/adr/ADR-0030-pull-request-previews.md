# ADR-0030 — Pull request previews on the live Workers

**TL;DR**
1. Every pull request from this repository gets a preview link for the app and for the landing page, posted as one comment on the pull request and updated on each push.
2. A preview is a **non-live version** of the existing Workers (`wrangler versions upload --preview-alias pr-<number>`), not a second Worker. Production keeps serving what `main` last deployed.
3. The app preview shares production's database and secrets; the workflow never runs migrations for a preview.
4. Pull requests from forks get no preview (GitHub withholds the secrets).
5. Reversal cost S.

| Field | Value |
|---|---|
| Status | Accepted (2026-12-01) |
| Deciders | Founder |
| Amends | ADR-0028 consequence "a branch cannot be tried on Cloudflare before it merges" |
| Related | ADR-0028, ADR-0029, `.github/workflows/preview.yml`, `docs/runbooks/deploy-and-rollback.md` §8 |

## Context

With one deployed environment (ADR-0028), the only way to see a change on Cloudflare was to merge it. The founder wants to see what a pull request changes before merging, without bringing back the second Worker and database that ADR-0028 removed.

Cloudflare can upload a version of a Worker without deploying it and give that version its own address. A preview alias gives it a stable address per pull request: `https://pr-<number>-<worker>.<subdomain>.workers.dev`.

## Decision

1. `.github/workflows/preview.yml` runs on `pull_request` (opened, synchronize, reopened) for branches of this repository. It builds everything, uploads a version of `slj-production` (`--env production`) and of `slj-site`, each with the alias `pr-<number>`, and posts or updates one comment with both links.
2. `preview_urls: true` in both `wrangler.jsonc` files, so deploys from `main` keep preview addresses switched on.
3. The workflow never applies D1 migrations. The comment warns when the pull request adds one.
4. The app preview keeps `APP_BASE_URL` at the production address. Google accepts only that callback, so signing in from a preview lands on the production app, and the CSRF guard refuses cookie-authenticated writes from the preview's origin. In practice the app preview shows signed-out screens.

## Alternatives considered

| Option | Why not |
|---|---|
| Bring back `slj-preview` (own Worker and database) | ADR-0028 removed it on purpose: a second set of secrets, Google callback and migrations |
| `wrangler preview` (Workers Previews) | Open beta in Wrangler 4.170; revisit when it is stable, since it can give previews their own bindings |
| One Worker per pull request | Leaves Workers to clean up, needs its own database or none at all |

## Consequences

**Good:** a link to click on every pull request within a few minutes; nothing new to clean up; the landing page preview is fully faithful (static, no bindings).

**Bad:** the app preview is not isolated. Code in a pull request runs against real data; a preview cannot exercise signed-in screens or a new migration.

**Bad (operations):** after a preview upload, the Worker's latest version is not the deployed one. `wrangler secret put` then refuses with "the latest version of your Worker isn't currently deployed". Redeploy `main` first (`gh workflow run deploy.yml --ref main`), or change the secret in the dashboard. Never run `wrangler versions secret put` followed by `versions deploy`: the new version would be built from the preview's code.

## Reversal cost

S: delete `preview.yml` and the two `preview_urls` lines.
