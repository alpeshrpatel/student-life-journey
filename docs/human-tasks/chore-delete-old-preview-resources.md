---
id: chore-delete-old-preview-resources
title: Delete the old slj-preview Worker, database and GitHub preview environment
kind: chore
status: open
priority: later
lead: 15 minutes
unblocks: nothing (clean-up; stops confusion and stray cost)
---

# Delete the old preview resources (ADR-0028)

**Why:** ADR-0028 reduced the system to one deployed environment, `slj-production`. The old preview resources still exist and can mislead you or an agent.

## Steps
1. Cloudflare → Workers & Pages → `slj-preview` → Settings → Delete.
2. Cloudflare → Storage & Databases → D1 → `slj-preview` → Delete. First check that nothing you need is in it (it only held test data).
3. Google Cloud Console → the web OAuth client: remove the preview callback URL and origin.
4. GitHub → repository Settings → Environments → delete `preview`; Settings → Secrets and variables → Actions → Variables → delete `PRODUCTION_URL`.

## How you know it is done
`wrangler d1 list` shows only `slj-prod` (and nothing named preview); the GitHub Environments page lists only `production`.

## When finished
Set `status: done` in this header, then run `python3 docs/plan/tools/tracker.py render`.
