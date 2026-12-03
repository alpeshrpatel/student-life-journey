---
id: chore-google-oauth-redirect-uris
title: Fix the Google OAuth redirect URIs for the new workers.dev address
kind: chore
status: done
priority: now
lead: 10 minutes
unblocks: Google sign-in on the live app, and S-R0-045
---

# Fix the Google OAuth redirect URIs

> **Done (reported by the founder, 2026-12-03):** the redirect URI was updated in Google. Not yet confirmed by a sign-in on the live app; that happens in [S-R0-045](S-R0-045.md) step 2.

**Why:** on 2026-12-01 the Cloudflare `workers.dev` subdomain changed to `landed`. The live app is now `https://slj-production.landed.workers.dev`. The old addresses no longer resolve, so Google sign-in on the live app fails until the OAuth client knows the new address.

## Steps
1. Open Google Cloud Console → APIs & Services → Credentials → the web OAuth client created in S-R0-011.
2. Under **Authorized JavaScript origins**, add `https://slj-production.landed.workers.dev`. Remove any `amargajananmohite200` entries.
3. Under **Authorized redirect URIs**, add `https://slj-production.landed.workers.dev/api/auth/callback/google`. Remove the old `amargajananmohite200` entries.
4. Keep `http://localhost:5173` and its callback (`/api/auth/callback/google` on the local API origin) if you still develop locally.
5. Save. Google can take a few minutes to apply it.

## How you know it is done
Open `https://slj-production.landed.workers.dev` in a private window, press the Google button, finish sign-in, and land on onboarding or the dashboard (no `redirect_uri_mismatch` error).

## Undo
Remove the added entries. Nothing in the repository changes.

## When finished
Set `status: done` in this file's header, then run `python3 docs/plan/tools/tracker.py render`.
