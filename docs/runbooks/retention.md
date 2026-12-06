# Retention

What the daily job deletes, and when. The job is `apps/api/src/cron/retention.ts` (rules) called from
`apps/api/src/cron/scheduled.ts` (03:00 UTC). It runs every rule in one database batch and logs one
`retention` line per rule with the number of rows deleted. Each rule deletes at most 500 rows per run;
a backlog clears over the next runs.

| Rule | Deletes | Cleaned by |
|---|---|---|
| `messages_90d` | Concierge messages older than 90 days | `retention.ts` |
| `conversation_summary_orphaned` | The summary of a conversation with no messages left | `retention.ts` |
| `ai_call` 30 days | Model-call log rows | `scheduled.ts` (S-R1-041) |
| Outbox `DONE` 7 days | Delivered events | `scheduled.ts` (S-R1-015) |
| `outbox_failed_30d` | Failed events older than 30 days | `retention.ts` |
| Usage counters | Daily counters older than 35 days | `scheduled.ts` (S-R1-023) |
| `place_cache_expired`, `geocode_cache_expired` | Cache rows past `expires_at` | `retention.ts` |
| `audit_12m` | Audit entries older than 12 months | `retention.ts` |
| `guests_inactive` | A guest (anonymous user) whose last session expired over 90 days ago, with all they own (up to 100 per run) | `retention.ts` |
| `sessions_expired_90d` | Session rows that expired over 90 days ago | `retention.ts` |

Sessions last 30 days, so an unused guest is removed about four months after the last visit.
A guest has no password, so once the session is gone the plan cannot be reached again.

Never deleted by any rule: a signed-in account's profile, relocation profile, tasks, housing options and
saved places. Those go only when the person deletes the account (Settings, Privacy).

## Check the last run

Open the Worker logs in the Cloudflare dashboard and filter for `"event":"retention"`. One line per rule.

## Run it by hand

Locally, start the Worker with `wrangler dev --test-scheduled` (from `apps/api`) and call
`curl "http://localhost:8787/__scheduled?cron=0+3+*+*+*"`. In production wait for 03:00 UTC.

## Not built yet

- **Inactive real accounts (24 months).** The product is younger than that. Build the rule, with an email
  warning (needs S-R2-031), before the first account reaches 23 months of inactivity: production launch
  plus 23 months. Add that date to the "Later" list in `PROGRESS_LOG.md` when the launch date is set.
- **Notifications (90 days) and waitlist emails.** Add their rules when those tables exist (S-R2-033, S-R2-058).
