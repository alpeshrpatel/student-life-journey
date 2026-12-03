---
id: chore-delete-old-preview-resources
title: Remove the leftover GitHub preview environment and PRODUCTION_URL variable
kind: chore
status: open
priority: later
lead: 5 minutes
unblocks: nothing (clean-up; stops confusion and stray cost)
---

# Delete the old preview resources (ADR-0028)

**Why:** ADR-0028 reduced the system to one deployed environment, `slj-production`. Leftovers from the old preview environment can mislead you or an agent.

## Already done (checked 2026-12-03)
- [x] `slj-preview` Worker deleted (its address answers 404)
- [x] `slj-preview` D1 database gone (`wrangler d1 list` no longer shows it)

## Remaining steps
1. Google Cloud Console → the web OAuth client: make sure no `slj-preview` callback URL or origin is left (not checkable from the repository).
2. GitHub → repository Settings → Environments → delete `preview`. The pull request preview workflow (`preview.yml`) does not use this environment.
3. GitHub → Settings → Secrets and variables → Actions → Variables → delete `PRODUCTION_URL` (it still holds the old address; no workflow reads it).

## How you know it is done
`gh api repos/{owner}/{repo}/environments -q '.environments[].name'` prints only `production`, and `gh variable list` shows no `PRODUCTION_URL`.

## When finished
Set `status: done` in this header, then run `python3 docs/plan/tools/tracker.py render`.
