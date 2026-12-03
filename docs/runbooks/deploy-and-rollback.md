# Deploy and rollback

For shipping the app and undoing a bad release. Commands run from the repository root. Transcripts are from a rehearsal on 2026-12-01 with Wrangler 4.165.0, made on the former `slj-preview` Worker (since removed, see ADR-0028); IDs are redacted.

There is **one deployed app**, plus a static landing page (section 7):

| Environment | Worker | Database | URL |
|---|---|---|---|
| production | `slj-production` | `slj-prod` | `https://slj-production.<subdomain>.workers.dev` |

The account's `workers.dev` subdomain is `landed` (changed from `amargajananmohite200` on 2026-12-01), so the app is `https://slj-production.landed.workers.dev` and the landing page `https://slj-site.landed.workers.dev`. The exact app URL is `APP_BASE_URL` in `apps/api/wrangler.jsonc`; it is also the sign-in base URL and the only origin allowed to send cookie-authenticated writes, so it must change whenever the subdomain does, together with the redirect URI `<APP_BASE_URL>/api/auth/callback/google` in the Google OAuth client. The deploy and preview workflows read the address from Wrangler's output and need no change. Commands on your machine need `wrangler login` once. Try unmerged branches locally (`pnpm dev`, `pnpm e2e`); a second hosted environment can be added when real traffic justifies it ([ADR-0028](../plan/adr/ADR-0028-single-deployed-environment.md)).

## 1. Normal deploy

Merging to `main` runs CI. When CI passes, the **Deploy** workflow builds, applies database migrations, deploys the app, checks `/api/v1/health`, and rolls the code back if that check fails.

```bash
gh run list --workflow deploy.yml --limit 3
gh run watch <run-id> --exit-status
curl -fsS "<url>/api/v1/health"        # "version" is the first 7 characters of the deployed commit
```

Redeploy `main` by hand (the workflow refuses other branches):

```bash
gh workflow run deploy.yml --ref main
```

If a step fails on a Cloudflare server error (seen once: `Internal authentication error: internal server error [code: 10500]`), rerun the failed job: `gh run rerun <run-id> --failed`. It passed on the next attempt.

Migrations run before the new code. A migration must work with both the previous and the new code.

## 2. Code rollback

Look at what is live and what came before it:

```bash
pnpm --filter @slj/api exec wrangler deployments list --env production
```

```text
Created:     2026-12-01T09:32:15.921Z
Message:     runbook rehearsal
Version(s):  (100%) <version-id>
```

Roll back to the previous version:

```bash
pnpm --filter @slj/api exec wrangler rollback --env production --message "<reason>" --yes
```

To go further back, add the version ID: `wrangler rollback <version-id> --env production …`. Setting a secret also creates a new version, so check the list if a secret changed since the last deploy.

Rehearsal output (shortened):

```text
before: {"status":"ok","version":"8696eff",…}
├ Finding latest stable Worker Version to rollback to
│  WARNING  You are about to rollback to Worker Version <version-id>.
│ Rolling back to a previous deployment will not rollback any of the bound resources (Durable Object, D1, R2, KV, etc).
╰  SUCCESS  Worker Version <version-id> has been deployed to 100% of traffic.
after:  {"status":"ok","version":"89707fb",…}
```

The previous version answered 8 seconds after the command started. A check made immediately after `SUCCESS` still showed the old version for a few seconds.

Confirm with the health `version`. Then fix `main`, or the next merge deploys the bad code again: revert the commit through a pull request and let the pipeline deploy it.

Limits:

- A code rollback does not undo database migrations or data changes.
- On a Worker's first ever deploy there is no earlier version: the command fails with `Could not find stable Worker Version to rollback to`.

## 3. Feature kill switch

Flags are the `FLAGS` variable of the `production` environment in `apps/api/wrangler.jsonc`, a JSON object. Missing keys keep their defaults; an unknown key stops the Worker with a configuration error.

| Flag | Default |
|---|---|
| `aiEnabled`, `conciergeEnabled`, `listingPasteEnabled`, `placesLiveEnabled`, `signupsOpen` | `true` |
| `readinessEnabled`, `pushEnabled` | `false` |

Example: `"FLAGS": "{\"signupsOpen\":false}"`. Merge the change; the pipeline deploys it. Check with `curl -fsS <url>/api/v1/config`.

In R0, `signupsOpen` only shows the closed message on the sign-in screen. The server does not refuse new sign-ups, and the other flags have no feature behind them yet.

## 4. Database point-in-time restore

Use after a bad migration or accidental data loss. A restore **overwrites the whole database**: every write after the restore point is lost, and in-flight queries are cancelled. D1 keeps 7 days on the free plan.

**Before any risky change, note a bookmark.** It is the reliable restore point:

```bash
pnpm --filter @slj/api exec wrangler d1 time-travel info slj-prod --env production
```

```text
⚠️ The current bookmark is '<bookmark>'
```

Restore to it:

```bash
pnpm --filter @slj/api exec wrangler d1 time-travel restore slj-prod --env production --bookmark=<bookmark>
```

Rehearsal on the former `slj-preview` database (marker row in `verification`):

```text
after insert:  "results":[{"id":"runbook-marker"}]
bookmark noted: <bookmark>
after delete:  "results":[]
🚧 Restoring database slj-preview from bookmark <bookmark>
✅ Database slj-preview restored back to bookmark <bookmark>
↩️ To undo this operation, you can restore to the previous bookmark: <undo-bookmark>
after restore: "results":[{"id":"runbook-marker"}]
```

**Keep the undo bookmark** that every restore prints.

### Restoring by time

Without a noted bookmark, use `--timestamp=<RFC3339>` instead. **Do not assume it gives the state at that moment.** Both rehearsals by time failed to bring the marker back:

| Attempt | Noted time | Result |
|---|---|---|
| 1 | 20 s after the insert | Restored to a bookmark older than the insert; the same bookmark answered for times up to about 27 s later |
| 2 | 150 s after an earlier restore had brought the row back; row present at that time | Restore succeeded but the row was absent |

So, when restoring by time:

1. Note the current bookmark first.
2. See which bookmark a time resolves to: `wrangler d1 time-travel info slj-prod --env production --timestamp=<RFC3339>`.
3. Restore, then query for the data you expect.
4. If it is missing, restore to the undo bookmark and try a different time.

Rows to check after any restore:

```bash
pnpm --filter @slj/api exec wrangler d1 execute slj-prod --remote --env production \
  --command "select name from d1_migrations; select count(*) from user; select count(*) from relocation_profile;"
```

If the restore removed a migration the live code needs, run `wrangler d1 migrations apply slj-prod --remote --env production`.

## 5. Secrets

| Where | Name |
|---|---|
| The Worker (`--env production`) | `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SENTRY_DSN` (optional) |
| GitHub secrets | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` |
| GitHub variables | `VITE_SENTRY_DSN`; optional `VITE_SITE_URL` (the landing page the app sends signed-out visitors to; default `https://slj-site.landed.workers.dev`, set it only when the landing page moves) |

```bash
pnpm --filter @slj/api exec wrangler secret list --env production          # names only
pnpm --filter @slj/api exec wrangler secret put <NAME> --env production    # set or rotate; prompts for the value
```

A new Worker secret applies at once, without a deploy.

If `secret put` refuses with "the latest version of your Worker isn't currently deployed", a pull request preview (section 8) uploaded a newer version. Redeploy `main` (`gh workflow run deploy.yml --ref main`), then set the secret, or set it in the Cloudflare dashboard. Do not use `wrangler versions secret put` with `versions deploy`: that version would carry the preview's code.

- **`BETTER_AUTH_SECRET`:** at least 32 characters (`openssl rand -base64 48`). Rotating it signs everyone out.
- **Google client secret:** create the new one in Google, set it on the Worker, then delete the old one.
- **Cloudflare token:** create a new token (Workers Scripts: Edit, D1: Edit, Account Settings: Read), update the GitHub secret, run a manual deploy of `main`, then delete the old token.

Never set `TEST_SUPPORT_TOKEN` on a Worker.

## 6. After any rollback

- [ ] `curl -fsS <url>/api/v1/health` shows `"status":"ok"` and the expected `version`
- [ ] Sentry shows no new errors for `production`
- [ ] A manual Google sign-in reaches the dashboard
- [ ] The incident is noted in `docs/runbooks/incidents.md` (create it with the first one)

Logs: Cloudflare dashboard → Workers → the Worker → Logs. Search for the `requestId` from an error response.

## 7. Landing page (`slj-site`)

A static Worker: no database, secrets or migrations (ADR-0029).

**Turn publishing on** (once, repository admin or a maintainer allowed to set variables):

```bash
gh variable set DEPLOY_SITE --body true
gh workflow run deploy.yml --ref main
```

Optional variables `PUBLIC_APP_URL` and `PUBLIC_SITE_URL` replace the `workers.dev` addresses built into the page. The job runs after the app's deploy job, checks that the page contains its headline, and rolls back if it does not.

**Check a change before merging:** `pnpm --filter @slj/site e2e`.

**Roll back by hand:**

```bash
pnpm --filter @slj/site exec wrangler deployments list
pnpm --filter @slj/site exec wrangler rollback
```

**Stop publishing:** `gh variable delete DEPLOY_SITE`. This leaves the live page as it is.

## 8. Pull request previews

Every pull request from a branch of this repository gets a comment from the **Preview** workflow with two links, updated on each push ([ADR-0030](../plan/adr/ADR-0030-pull-request-previews.md)):

| What | Address |
|---|---|
| Landing page | `https://pr-<number>-slj-site.<subdomain>.workers.dev` |
| App | `https://pr-<number>-slj-production.<subdomain>.workers.dev` |

These are uploaded versions, not deployments: production does not change until the pull request merges.

- The app preview uses the **production database and secrets**. Migrations are not applied, signing in sends you to the production app, and anything it writes is real data.
- Pull requests from forks and from bots without secrets get no preview.
- No preview link in the comment: check that preview URLs are on (Cloudflare dashboard → Workers → the Worker → Settings → Domains & Routes → Preview URLs). `preview_urls: true` in `wrangler.jsonc` turns them back on at the next deploy from `main`.
