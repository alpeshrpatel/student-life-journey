---
id: chore-choose-email-provider
title: Choose an email provider so Landed can send people their plan
kind: chore
status: open
priority: later
lead: 30 minutes
unblocks: "Email me my plan" (the start flow already saves the address)
---

# Choose an email provider

**Why:** the start flow asks for an optional email (ADR-0034) and saves it as `profile.contact_email`, but nothing is sent yet. The plan-ready screen says "Sending a copy by email is coming soon".

## Steps
1. Pick a provider that works from Cloudflare Workers over HTTPS. Options: Cloudflare Email Service (if your account has it), Resend, Postmark. All have a free tier big enough for a beta.
2. Verify a sending domain (this needs the domain from S-R2-028, or a subdomain you already own).
3. Create an API key with send-only rights. Do not paste it in chat or commit it.
4. Tell the executor which provider you chose; it will write the story (email template, unsubscribe link, rate limit) and ask you to run `wrangler secret put` for the key.
5. Add one line to the privacy notice: what the email is used for and how to remove it (Settings).

## How you know it is done
A test address receives "Your Landed plan" from your domain, and the email passes SPF and DKIM.

## Undo
Delete the API key at the provider; addresses stay stored but nothing is sent.

## When finished
Set `status: done` in this header, then run `python3 docs/plan/tools/tracker.py render`.
