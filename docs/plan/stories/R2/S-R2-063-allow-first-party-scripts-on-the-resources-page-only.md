# S-R2-063 — Allow first-party scripts on the Resources page only

**Status:** TODO   <!-- TODO / IN PROGRESS / DONE / BLOCKED. The executor updates this line and docs/BOARD.md. -->

| Field | Value |
|---|---|
| Release | R2 |
| Epic | Growth |
| Type | infra |
| Size | S (≤2 h) |
| Priority | P2 |
| Depends on | S-R2-056 |
| Blocks | S-R2-067, S-R2-068, S-R2-069 |
| Executor tier | Tier-2 — one rule change in tests and headers, one ADR |
| Platforms | web |
| Parallel-safe with | S-R2-009 to S-R2-062 except S-R2-058 |

> **Context (2026-12-01):** Builds on the public `/resources` page added by PR #26 (`feat/resources-hub`, a no-story commit): `apps/site/src/pages/resources.astro`, `apps/site/src/content/resources.ts` (55 sites in 10 groups, all copy in one file), `apps/site/test/resources.test.mjs`. The site is static, ships no JavaScript today, and its `_headers` allow only this host (`script-src 'self'`, `img-src 'self' data:`, `font-src 'self'`, `connect-src 'self'`).

## 1. Why
Search, filters and a saved list on the Resources page need a little JavaScript. The site is built to ship none (`S-R2-056`, `S-R2-057` AC6), and a build test enforces it. This story changes that rule narrowly, once, so the interactive stories do not each argue with the tests.

## 2. Context pack
- Relevant docs: `docs/plan/adr/ADR-0029-landing-page-worker.md`; `docs/plan/11_GO_TO_MARKET.md` §13 (ethics: no tracking); `docs/plan/stories/R2/S-R2-058-*.md` (also needs a script on the site).
- **Files to read first:** `apps/site/test/build.test.mjs` (tests "no page ships or loads a script" and "what a page loads comes only from this site or the app"), `apps/site/public/_headers`, `apps/site/astro.config.mjs` (`assetsInlineLimit: 0` keeps small scripts out of the HTML), `apps/site/e2e/landing.spec.ts`.
- **Files to create:** `docs/plan/adr/ADR-0031-first-party-scripts-on-the-site.md`, `apps/site/test/script-pages.json` (the list of pages that may ship a script), `apps/site/src/scripts/` (the folder for page scripts; empty apart from a `README.md` line).
- **Files to modify:** `apps/site/test/build.test.mjs`, `apps/site/e2e/landing.spec.ts`, `docs/plan/stories/R2/S-R2-058-add-waitlist-endpoint-and-form.md` (its note about the "no script" tests).
- **Files you must NOT touch:** `apps/web/**`, `apps/api/**`, `apps/site/public/_headers` unless a test proves it is needed (the CSP already allows same-host scripts).
- Env vars: none.

## 3. Design notes
- Rule written in the ADR: a page may ship JavaScript only if it is listed in `test/script-pages.json` (start with `resources/index.html`). Scripts are **external files on this host** (the CSP stays `script-src 'self'`; no `'unsafe-inline'`). No third-party script, no analytics, no tag manager, no framework (the "no React runtime" test stays).
- Every script is an enhancement: with scripts off the page still shows every link (page content is the same HTML). A control that only works with a script is rendered hidden and revealed by that script, so there are no dead buttons.
- Budget in the ADR: scripts on one page at most 30 KB uncompressed in total (enforced later by `S-R2-072`).
- `S-R2-058` also puts a script on the home page. Whichever story lands first creates `script-pages.json`; the other adds its page to the list. Say so in both PR descriptions.
- Update the test names so they say what they now check; the home page and the 404 page must still fail the test if a script appears.

## 4. Steps
1. Write ADR-0031 (Status: Proposed; the founder accepts it in the PR).
2. Add `script-pages.json`; change the two build tests to read it.
3. Add a placeholder script on the Resources page only to prove the tests (a one-line `console.debug`-free no-op module in `src/scripts/`), then remove it, or keep it behind the first interactive story. Do not ship an unused script.
4. Commit: `chore(site): allow first-party scripts on listed pages (S-R2-063)`.

## 5. Acceptance criteria
- AC1: Given the built home page and 404 page, then neither contains a `<script>` or loads a `.js` file.
- AC2: Given a test fixture that adds a same-host module script to `resources/index.html`, then the "ships no script" test passes for that page.
- AC3 (negative): Given the same script added to `index.html`, or a script whose `src` is on another host, or an inline `<script>` with content, then the test fails and names the page.
- AC4: Given the response headers for `/resources`, then `Content-Security-Policy` has `script-src 'self'` and no `'unsafe-inline'`.
- AC5: Given scripts are disabled in the browser, then `/resources` still shows every site link (same count as with scripts).

## 6. Tests to write
`apps/site/test/build.test.mjs` (AC1 to AC3 with a temporary fixture written to a temp copy of `dist`, not to the real build); `e2e` project with `javaScriptEnabled: false` for AC5; AC4 reads `dist/_headers`.

## 7. Verification commands
```bash
pnpm --filter @slj/site typecheck && pnpm --filter @slj/site test   # expected: pass
pnpm --filter @slj/site e2e                                         # expected: pass
pnpm lint                                                           # expected: exit 0
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated (screenshots at three widths where the page looks different)
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR updated if relevant
- [ ] Safety rules (spec §23) not violated; the site still loads nothing from another host

## 9. Stop conditions
- You are about to add `'unsafe-inline'` to the CSP, a third-party script, or a framework: stop.
- You are about to allow scripts on the home page without `S-R2-058`: stop and ask.

## 10. Rollback / undo note
`git revert`; the tests return to "no page ships a script".

## 11. Out of scope
The scripts themselves (`S-R2-067` to `S-R2-069`); the waitlist form (`S-R2-058`); analytics of any kind.
