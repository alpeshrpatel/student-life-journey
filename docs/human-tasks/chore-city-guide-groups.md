---
id: chore-city-guide-groups
title: Add a contact route for city guide group submissions, and vet any chat groups
kind: chore
status: open
priority: later
lead: 20 minutes
unblocks: the "Group submissions open soon" slot on every city guide
---

# Open group submissions on the city guides

**Why:** each city guide has a Community slot for WhatsApp and Telegram groups. We list none, because no invite link can be verified from here and invite links expire or get abused.

**Do:**
1. Pick a route for submissions: a contact email (the legal pages also wait on one) or a form. Tell the executor, who replaces the "Group submissions open soon" text in `apps/site/src/content/site.ts` (`chatCta`) with a real link.
2. For each group someone submits: open the invite yourself, check it is for students or newcomers, open to new members, and run by a named organiser. Then add it to that city's data file with the date you checked it.

**Never:** paste an invite link you have not opened.
