---
id: chore-roll-cloudflare-token
title: Roll the Cloudflare API token that was pasted in chat
kind: chore
status: open
priority: now
lead: 10 minutes
unblocks: security (a leaked token can deploy and read your data)
---

# Roll the Cloudflare API token

**Why:** a Cloudflare API token was pasted into a chat. Treat it as compromised. It can deploy Workers and touch D1.

## Steps
1. Cloudflare dashboard → My Profile → API Tokens. Find the token that was pasted, **Roll** it (or delete it and create a new one with the same permissions: Workers Scripts edit, D1 edit, Account settings read).
2. GitHub → repository Settings → Secrets and variables → Actions → update the secret `CLOUDFLARE_API_TOKEN` with the new value. Keep the value nowhere else.
3. Check `CLOUDFLARE_ACCOUNT_ID` is still present.
4. Re-run the deploy workflow once to prove it works: `gh workflow run deploy.yml --ref main` and watch it go green.

## How you know it is done
The old token is gone from the dashboard and the deploy workflow succeeds with the new one.

## When finished
Set `status: done` in this header, then run `python3 docs/plan/tools/tracker.py render`.
