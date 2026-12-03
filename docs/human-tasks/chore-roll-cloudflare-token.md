---
id: chore-roll-cloudflare-token
title: Put the rolled Cloudflare token into GitHub and prove a deploy
kind: chore
status: open
priority: now
lead: 10 minutes
unblocks: the next deploy and pull request previews
---

# Roll the Cloudflare API token

**Why:** a Cloudflare API token was pasted into a chat. GitHub uses a Cloudflare token for deploys and pull request previews.

## Already done
- [x] Token rolled in Cloudflare (reported by the founder, 2026-12-03)

## Remaining steps
The GitHub secret `CLOUDFLARE_API_TOKEN` was last changed on **2026-11-30**, before the roll (checked 2026-12-03). If the token you rolled is the one GitHub holds, the next deploy will fail until the secret is updated.

1. GitHub → repository Settings → Secrets and variables → Actions → `CLOUDFLARE_API_TOKEN` → Update, and paste the new value. Or run `gh secret set CLOUDFLARE_API_TOKEN` in your own terminal (it prompts; do not paste the value into a chat).
2. Check `CLOUDFLARE_ACCOUNT_ID` is still present.
3. Prove it works: `gh workflow run deploy.yml --ref main`, then watch it go green.

## How you know it is done
`gh secret list` shows today's date for `CLOUDFLARE_API_TOKEN`, and a Deploy run after that date succeeds.

## When finished
Set `status: done` in this header, then run `python3 docs/plan/tools/tracker.py render`.
