# S-R2-064 — Decide how to source and show other companies' logos

**Status:** WAITING HUMAN · guide: ../../../human-tasks/S-R2-064.md   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R2 |
| Epic | Growth |
| Type | chore |
| Size | S (≤2 h) |
| Priority | P2 |
| Depends on | S-R2-056 |
| Blocks | S-R2-065 |
| Executor tier | HUMAN — a judgement about other companies' brands |
| Platforms | web |
| Parallel-safe with | every story |

> **Context (2026-12-01):** Builds on the public `/resources` page added by PR #26 (`feat/resources-hub`, a no-story commit): `apps/site/src/pages/resources.astro`, `apps/site/src/content/resources.ts` (55 sites in 10 groups, all copy in one file), `apps/site/test/resources.test.mjs`. The site is static, ships no JavaScript today, and its `_headers` allow only this host (`script-src 'self'`, `img-src 'self' data:`, `font-src 'self'`, `connect-src 'self'`).

## 1. Why
Showing a brand's logo next to its name makes the page easier to scan, but the logos belong to other companies (Zillow, Yelp, Google, Meta and so on). Before any logo goes into the repository, the founder decides where logos come from and the rules for showing them. This story is a decision, not code. It is not legal advice; if unsure, ask a lawyer.

## 2. Context pack
- Relevant docs: `docs/plan/11_GO_TO_MARKET.md` §13 (ethics: no false endorsement); `docs/plan/02_PRODUCT_STRATEGY.md` (no sponsored placement).
- **Files to read first:** `apps/site/src/content/resources.ts` (the 55 sites and the disclaimer line), `apps/site/public/_headers` (images must be files on this host).
- **Files to create:** `docs/plan/adr/ADR-0032-third-party-logos.md`.
- **Files to modify:** —
- **Files you must NOT touch:** Everything under `apps/`.
- Env vars: none.

## 3. Design notes
Decide, then write down in ADR-0032:
- **Source for each logo, in this order of preference:** (1) a logo set whose licence allows reuse (open the licence file of the set and check it; a permissive licence for the artwork does not remove the brand owner's trademark); (2) the brand's own press or brand-assets page, if its terms allow showing the logo to identify a link to it; (3) no logo, and the page shows a generated lettermark tile. Never hotlink a logo from another host (the CSP blocks it, and it leaks visitors' addresses).
- **How a logo may appear:** small, as a label for the link it sits beside, in the colours the owner supplies (no recolouring, no distortion), never larger or more prominent than our own marks, never implying the company endorses or sponsors us. The page already says "We are not affiliated with them and do not get paid for the links"; keep that line near the logos.
- **Takedown:** who a brand contacts (an email address on the site) and how fast a logo is removed (suggest two working days).
- **Exceptions list:** any brand whose terms forbid use; those get lettermarks.
- **Paid placement:** none. A logo is never a reward for being a partner (keeps the page honest before ratings exist).

## 4. Steps
1. Skim the brand terms for a few of the biggest names; decide the rule, not 55 case-by-case rulings.
2. Write ADR-0032 with the sources, the display rules, the takedown contact and the exceptions list.
3. Set the story `DONE` in the tracker.

## 5. Acceptance criteria
- AC1: ADR-0032 exists, with a section for each of: allowed sources, display rules, takedown contact and timing, exceptions.
- AC2: ADR-0032 names a real contact address for brand owners (supplied by the founder).
- AC3 (negative): ADR-0032 does not allow hotlinking, recolouring, or any logo placement that depends on a payment or partnership.

## 6. Tests to write
None (a document). `S-R2-065` reads the ADR and its tests check the rules.

## 7. Verification commands
```bash
test -f docs/plan/adr/ADR-0032-third-party-logos.md && echo ok   # expected: ok
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated (screenshots at three widths where the page looks different)
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR updated if relevant
- [ ] Safety rules (spec §23) not violated; the site still loads nothing from another host

## 9. Stop conditions
- You find a brand whose terms say no logos at all: it goes on the exceptions list; do not argue.
- You are unsure a use is allowed: the answer is a lettermark.

## 10. Rollback / undo note
Edit or supersede the ADR.

## 11. Out of scope
Writing the code (`S-R2-065`); ratings or partner programmes.

## 12. Execution record

- **Result:** BLOCKED (waiting for the founder)
- **When / branch / commit / PR:** 2026-12-03 · `feat/resources-experience` · `5a4ca43633` · https://github.com/alpeshrpatel/student-life-journey/pull/30

### What changed
- ADR-0032 drafted with the founder's choice: each site's own icon, fetched once and committed

### Where to look
- `docs/plan/adr/ADR-0032-third-party-logos.md`, `docs/human-tasks/S-R2-064.md`

### Decisions and why
- The founder chose fetched site icons on 2026-12-03, knowing permission is unclear for many brands

### Verification
| Command | Result |
|---|---|
| `test -f docs/plan/adr/ADR-0032-third-party-logos.md` | pass |

### Acceptance criteria
| AC | Result | Evidence |
|---|---|---|
| AC1 | PASS | ADR sections |
| AC2 | NOT RUNNABLE LOCALLY | the founder has not given a contact address |
| AC3 | PASS | ADR display rules |

### Deviations from the story
The executor drafted the ADR; the story expects the founder to write it.

### Follow-ups for the founder
Give the removal contact, accept the ADR, mark the story `DONE`.

### Re-check and rollback
Revert the ADR.

### History
- 2026-12-03 — status -> WAITING HUMAN
