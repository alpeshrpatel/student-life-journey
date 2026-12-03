# S-R0-041 — Write README and runbook index

**Status:** DONE · done · commit `f4b83aabc7` · PR https://github.com/alpeshrpatel/student-life-journey/pull/4   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R0 |
| Epic | Repo Foundation |
| Type | docs |
| Size | S (≤2 h) |
| Priority | P1 |
| Depends on | S-R0-038 |
| Blocks | S-R0-046 |
| Executor tier | Tier-1 — documentation from existing facts |
| Platforms | backend, web |
| Parallel-safe with | S-R0-040, S-R0-042 |

## 1. Why
A new person or a new AI session must be able to run, test and deploy the project from the README alone (risk RK-16).

## 2. Context pack
- Relevant docs: `docs/plan/04_REPO_STRUCTURE_AND_CONVENTIONS.md` §1, §2, §7; `docs/plan/03_ARCHITECTURE.md` §2, §16.
- **Files to read first:** root `package.json`, `apps/api/package.json`, `apps/web/package.json`, `apps/api/.dev.vars.example`, `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`.
- **Files to create:** `README.md`, `docs/runbooks/README.md`.
- **Files to modify:** none.
- **Files you must NOT touch:** `docs/plan/**`.
- Env vars: documented, not changed.

## 3. Design notes
- `README.md` sections, in order: (1) What this is — two sentences and the promise; (2) Status — current release and a link to `docs/BOARD.md`; (3) Quick start — prerequisites (Node 24, pnpm 12), `pnpm install`, copy `apps/api/.dev.vars.example` to `apps/api/.dev.vars`, `pnpm --filter @slj/api db:migrate:local`, `pnpm dev`, open `http://localhost:5173`; (4) Commands — the root script table; (5) Repository map — the top two levels of the tree with one line each; (6) How work is done — stories in `docs/plan/stories`, branch and commit convention, Definition of Done link; (7) Environments and deploy — table of `dev`, `test`, `preview`, `production` and the fact that `main` deploys automatically; (8) Safety rules — the eight rules of spec §23 as a list; (9) Licence — proprietary.
- `docs/runbooks/README.md`: an index table (Runbook | When to use | File) listing `deploy-and-rollback.md` (S-R0-042) and placeholders marked "added by S-…": `incidents.md` (first incident), `weekly-review.md` (S-R1-095), `mobile-release-checklist.md` (S-R2-055), `restore.md` (S-R2-026).
- Every command in the README must be copy-pasteable and must have been run by the executor.
- Edge cases: do not document features that do not exist yet; do not include secrets, account IDs or personal email addresses.

## 4. Steps
1. Write both files.
2. Follow the Quick start from a fresh clone in a temporary folder → the app runs.
3. `pnpm format:check` → passes.
4. Commit: `docs(repo): write README and runbook index (S-R0-041)`.

## 5. Acceptance criteria
- AC1: Given a fresh clone and only the README, when its Quick start is followed, then the dashboard is reachable locally after signing in.
- AC2: Given the README, when searching for "TODO" or "coming soon", then nothing is found.
- AC3 (negative): Given the README, when searching for tokens, DSNs or database IDs, then none appear.

## 6. Tests to write
N/A — documentation.

## 7. Verification commands
```bash
pnpm format:check                          # expected: pass
grep -n -i -E "todo|coming soon" README.md  # expected: no output
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR/.env.example updated if relevant
- [ ] Safety rules (spec §23) not violated

## 9. Stop conditions
- A Quick start command fails: fix the README only if the command was wrong; if the project is broken, stop and report.

## 10. Rollback / undo note
`git revert`.

## 11. Out of scope
The deploy runbook (`S-R0-042`); API documentation (`S-R1-087`).

## 12. Execution record

_Migrated from the old execution log on 2026-12-02. Entries written from now on follow the template in `docs/plan/EXECUTOR_PROMPT.md` (section G)._

- **Result:** DONE*
- **When:** 2026-11-30T19:39Z · **Tier / size:** 1 / S · **Branch:** `claude/project-thread-j864y6`
- **Code commit:** `f4b83aabc7` — `docs(repo): write README and runbook index (S-R0-041)`
- **Size of change:** 2 files changed, 111 insertions(+); main areas: `README.md`, `docs/runbooks/README.md`
- **What changed:**
  - `README.md` with the nine sections in order; Quick start includes a copy-paste local sign-in through the dev-only test session endpoint, because Google sign-in waits for S-R0-011.
  - `docs/runbooks/README.md` index with `deploy-and-rollback.md` and the four placeholders, each marked "added by …".
- **Verification:**
  | Command | Result |
  |---|---|
  | Fresh `git clone` → `pnpm install` → copy `.dev.vars` → `db:migrate:local` → `pnpm dev` → README console snippet → wizard (Playwright) | reached `/dashboard` |
  | `pnpm build`, `pnpm --filter @slj/api db:generate` in the fresh clone | pass / "No schema changes" |
  | `pnpm format:check` | pass |
  | `grep -n -i -E "todo\|coming soon" README.md` | no output |
- **Acceptance criteria:** AC1 PASS — fresh clone reaches the dashboard after signing in (dev session) · AC2 PASS — grep empty · AC3 PASS — no tokens, DSNs or database IDs (the only token shown is the public dev constant `local-test-token`)
- **Deviations:** started before its dependency S-R0-038 (deploy workflow), which waits on the Cloudflare account. The "Environments and deploy" section states plainly that preview and production are not configured and that nothing deploys today. The first fresh-clone run failed: an empty `TEST_SUPPORT_TOKEN=` in the copied `.dev.vars` overrode the dev token; fixed in `0c3703b186` (`fix(api)… (S-R0-015)`).
- **Follow-ups for the founder:** when S-R0-038 lands, update the "Environments and deploy" rows (that is why this is DONE*, not DONE). `docs/BOARD.md` is stale (2026-11-14) and the README links to it.

### History
- 2026-12-02 — record migrated from the old execution log
