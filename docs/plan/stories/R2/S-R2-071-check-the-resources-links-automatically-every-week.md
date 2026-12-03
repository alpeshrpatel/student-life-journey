# S-R2-071 — Check the Resources links automatically every week

**Status:** DONE* · in review* · commit `e6502f8469` · PR https://github.com/alpeshrpatel/student-life-journey/pull/30   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R2 |
| Epic | Growth |
| Type | infra |
| Size | S (≤2 h) |
| Priority | P2 |
| Depends on | S-R2-056 |
| Blocks | — |
| Executor tier | Tier-2 — a small script, a scheduled workflow and a unit test |
| Platforms | ci |
| Parallel-safe with | every story |

> **Context (2026-12-01):** Builds on the public `/resources` page added by PR #26 (`feat/resources-hub`, a no-story commit): `apps/site/src/pages/resources.astro`, `apps/site/src/content/resources.ts` (55 sites in 10 groups, all copy in one file), `apps/site/test/resources.test.mjs`. The site is static, ships no JavaScript today, and its `_headers` allow only this host (`script-src 'self'`, `img-src 'self' data:`, `font-src 'self'`, `connect-src 'self'`).

## 1. Why
The page is 55 links to other people's sites. Some will move or disappear. A weekly check finds a dead link before a visitor does, without anyone clicking through the list.

## 2. Context pack
- Relevant docs: `.github/workflows/` (existing workflows for the style), `docs/plan/adr/ADR-0030-pull-request-previews.md` (how CI runs here).
- **Files to read first:** `apps/site/src/content/resources.ts`, an existing workflow under `.github/workflows/`, `apps/site/package.json`.
- **Files to create:** `apps/site/scripts/check-links.mjs`, `apps/site/scripts/link-status.mjs` (pure classification), `apps/site/test/link-status.test.mjs`, `.github/workflows/resource-links.yml`.
- **Files to modify:** `apps/site/package.json` (a `check-links` script), `docs/runbook` entry if a runbook folder exists.
- **Files you must NOT touch:** `apps/web/**`, `apps/api/**`.
- Env vars: none.

## 3. Design notes
- **Classification (pure, tested):** from the final response, a link is `ok` (2xx, or a redirect that ends on the same registrable domain), `moved` (redirect to a different domain), `broken` (404, 410, 5xx after retries, DNS or TLS failure), or `unknown` (401, 403, 429, 999 or a timeout: many big sites refuse automated requests, so these are **not** reported as broken).
- **Requests:** `HEAD`, falling back to `GET` when `HEAD` is refused; 10 s timeout; two retries with a pause; at most 5 at a time; one request per site; `User-Agent: slj-link-check` with no personal details. Nothing about any visitor is involved.
- **Workflow:** runs on a weekly schedule and on manual dispatch. It never commits. If any link is `broken` or `moved`, it opens or updates **one** GitHub issue titled "Resources: links to check" listing the sites and addresses, and closes it when all are fine. A green or unknown-only run changes nothing.
- The workflow has `permissions: issues: write, contents: read` and nothing else.
- Because it needs the open internet it is **not** part of the normal `verify` job.

## 4. Steps
1. `link-status.mjs` and its test first.
2. The runner script (`node scripts/check-links.mjs`, prints a table, exits 1 on broken links).
3. The workflow.
4. Commit: `chore(site): check Resources links weekly (S-R2-071)`.

## 5. Acceptance criteria
- AC1: Given sample responses, then 200 is `ok`; 301 to the same domain is `ok`; 301 to another domain is `moved`; 404 and a DNS error are `broken`; 403 and 429 are `unknown`.
- AC2: Given the runner on the real list, then it checks all 55 sites with at most five requests at a time and ends within five minutes.
- AC3: Given a broken link, then the workflow opens one issue (and updates it on the next run, not a second one).
- AC4 (negative): Given only `unknown` results, then no issue is opened.
- AC5 (negative): Given the workflow file, then it has no `contents: write` and no secrets other than the default token.

## 6. Tests to write
`apps/site/test/link-status.test.mjs` (AC1, AC4 logic); AC2, AC3 shown by one manual run (`workflow_dispatch`) recorded in `EXECUTION_LOG.md`, so the story may end `DONE*`; AC5 by a text check of the workflow.

## 7. Verification commands
```bash
node --test apps/site/test/link-status.test.mjs   # expected: pass
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated (screenshots at three widths where the page looks different)
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR updated if relevant
- [ ] Safety rules (spec §23) not violated; the site still loads nothing from another host

## 9. Stop conditions
- You want to commit status files or change the page automatically: stop; a person decides.

## 10. Rollback / undo note
Delete the workflow file.

## 11. Out of scope
Showing "last checked" on the page; replacing a broken link (a person does that).

## 12. Execution record

- **Result:** DONE*
- **When / branch / commit / PR:** 2026-12-03 · `feat/resources-experience` · `e6502f8469` — `chore(site): check Resources links weekly (S-R2-071)` · https://github.com/alpeshrpatel/student-life-journey/pull/30

### What changed
- A weekly workflow checks every link and keeps one GitHub issue

### Where to look
- `.github/workflows/resource-links.yml`, `apps/site/scripts/check-links.mjs`

### Decisions and why
- 406 counts as unknown too: Uber answers automated requests with it.
- S-R2-063 and S-R2-065 to 072 were built together as one page, then committed story by story. Only the branch head was verified; single commits in between may not build.

### Verification
| Command | Result |
|---|---|
| `pnpm typecheck` / `pnpm lint` / `pnpm format:check` | pass |
| `pnpm test` | pass on the finished branch (api 188, web 268, domain 124, contracts 7, api-client 15; site 44 at the end) |
| `pnpm --filter @slj/site e2e` | 36 passed |

### Acceptance criteria
| AC | Result | Evidence |
|---|---|---|
| AC1 | PASS | `link-status.test.mjs` |
| AC2 | PASS | local run on 2026-12-03: 77 links; 12 unknown (403, 429), Uber 406, none missing |
| AC3 | NOT RUNNABLE LOCALLY | needs the workflow on GitHub |
| AC4 | PASS | `link-status.test.mjs`; the script exits 0 for unknown only |
| AC5 | PASS | `link-status.test.mjs` workflow check |

### Deviations from the story
406 added to the unknown list. City transit links are checked as well.

### Follow-ups for the founder
After merge, run the workflow once by hand (Actions, Resource links).

### Re-check and rollback
`pnpm --filter @slj/site test && pnpm --filter @slj/site e2e`. Undo by reverting the pull request.

### History
- 2026-12-03 — status -> IN PROGRESS
- 2026-12-03 — status -> DONE* (commit e6502f8469)
- 2026-12-03 — PR opened: https://github.com/alpeshrpatel/student-life-journey/pull/30
