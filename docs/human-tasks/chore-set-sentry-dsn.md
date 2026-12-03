---
id: chore-set-sentry-dsn
title: Set SENTRY_DSN on the Worker and send the two test errors
kind: chore
status: open
priority: soon
lead: 20 minutes
unblocks: S-R0-040 acceptance criteria, S-R0-045 (R0 release check)
---

# Set `SENTRY_DSN` and prove errors reach Sentry

**Why:** the code reports errors to Sentry only when `SENTRY_DSN` exists on the Worker. Without it, production errors are invisible. This is the open part of S-R0-040 (`DONE*`).

## Steps
1. Sentry → project **slj-api** → Settings → Client Keys (DSN) → copy the DSN. (Treat it as a secret anyway; never paste it in chat or commit it.)
2. From the repository root: `pnpm --filter @slj/api exec wrangler secret put SENTRY_DSN --env production`, paste the DSN.
   If wrangler says "the latest version of your Worker isn't currently deployed", follow `docs/runbooks/deploy-and-rollback.md` (section on secrets).
3. Trigger the two test errors described in steps 3 and 4 of `docs/plan/stories/R0/S-R0-040-*.md`. Note: the API trigger `health?boom=1` only fires in a `preview` environment, which no longer exists (ADR-0028), so ask the executor for a small follow-up story before relying on it. The web error can be triggered from the browser console of the live app.
4. In Sentry, confirm both events appear within a minute, with no email addresses or tokens in them.

## How you know it is done
One API event in **slj-api** and one browser event in **slj-web**, both with readable stack traces.

## Undo
`pnpm --filter @slj/api exec wrangler secret delete SENTRY_DSN --env production`.

## When finished
Set `status: done` in this header, then run `python3 docs/plan/tools/tracker.py render`.
