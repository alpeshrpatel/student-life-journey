# S-R0-033 — Add commit hooks and commit linting

**Status:** DONE · done · commit `8ca1e1d674` · PR https://github.com/alpeshrpatel/student-life-journey/pull/2   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R0 |
| Epic | Repo Foundation |
| Type | infra |
| Size | XS (<30 min) |
| Priority | P2 |
| Depends on | S-R0-003 |
| Blocks | — |
| Executor tier | Tier-1 — standard husky, lint-staged and commitlint setup |
| Platforms | backend, web |
| Parallel-safe with | all R0 feature stories |

## 1. Why
Formatting on commit and a story ID in every commit subject keep history traceable to the backlog.

## 2. Context pack
- Relevant docs: `docs/plan/04_REPO_STRUCTURE_AND_CONVENTIONS.md` §7, §11.
- **Files to read first:** root `package.json`.
- **Files to create:** `.husky/pre-commit`, `.husky/commit-msg`, `.lintstagedrc.json`, `commitlint.config.js`.
- **Files to modify:** root `package.json` (devDependencies `husky@^9.1.7`, `lint-staged@^17.6.0`, `@commitlint/cli@^21.2.4`, `@commitlint/config-conventional`; script `"prepare": "husky"`).
- **Files you must NOT touch:** CI workflow.
- Env vars: none.

## 3. Design notes
- `.husky/pre-commit`: `pnpm lint-staged`. `.husky/commit-msg`: `pnpm commitlint --edit "$1"`.
- `.lintstagedrc.json`: `{ "*.{ts,tsx}": ["eslint --fix", "prettier --write"], "*.{json,md,css,yml,yaml}": ["prettier --write"] }`.
- `commitlint.config.js`: extends `@commitlint/config-conventional`; `type-enum` = `feat, fix, refactor, test, docs, chore, ci, build, perf`; `scope-enum` = `api, web, domain, contracts, ai, client, mobile, site, repo`; a custom rule `story-id` (via `plugins`) that fails unless the subject ends with `(S-R\d-\d{3})` or `(no-story)`.
- Edge cases: merge and revert commits are ignored by commitlint defaults; Renovate commits use `(no-story)` through its `commitMessageSuffix` (add `"commitMessageSuffix": "(no-story)"` to `renovate.json`).

## 4. Steps
1. Install and create the files; `pnpm install` runs `prepare`.
2. `echo "feat(api): x" | pnpm commitlint` → fails (no story ID). `echo "feat(api): add thing (S-R0-033)" | pnpm commitlint` → passes.
3. Commit: `build(repo): add commit hooks and commit linting (S-R0-033)`.

## 5. Acceptance criteria
- AC1: Given a staged unformatted `.ts` file, when committing, then it is formatted in the commit.
- AC2 (negative): Given the message `fix: stuff`, when committing, then the commit is rejected.
- AC3: Given `chore(repo): update dependencies (no-story)`, when linted, then it passes.

## 6. Tests to write
N/A — verified by step 2.

## 7. Verification commands
```bash
echo "feat(web): add thing (S-R0-033)" | pnpm commitlint   # expected: exit 0
echo "feat(web): add thing" | pnpm commitlint ; echo $?     # expected: non-zero
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR/.env.example updated if relevant
- [ ] Safety rules (spec §23) not violated

## 9. Stop conditions
- Hooks break CI installs (`prepare` failing where `.git` is absent): guard with `husky || true` and report.

## 10. Rollback / undo note
Delete `.husky/`; remove the `prepare` script.

## 11. Out of scope
Server-side enforcement (branch protection is in `S-R0-031`).

## 12. Execution record

_Migrated from the old execution log on 2026-12-02. Entries written from now on follow the template in `docs/plan/EXECUTOR_PROMPT.md` (section G)._

- **Result:** DONE
- **When:** 2026-11-20T22:04Z · **Tier / size:** 1 / XS · **Branch:** `exec/batch-01-r0`
- **Code commit:** `8ca1e1d674` — `build(repo): add commit hooks and commit linting (S-R0-033)`
- **Size of change:** 7 files changed, 554 insertions(+), 2 deletions(-)
- **What changed:**
  - Husky 9 hooks: `pre-commit` runs `pnpm lint-staged` (`eslint --fix` and `prettier --write` on staged TypeScript; Prettier on json/md/css/yml); `commit-msg` runs commitlint; root `prepare` script is `husky`.
  - `commitlint.config.js`: conventional config with the type and scope lists from the story and a custom `story-id` rule (subject must end with `(S-Rn-NNN)` or `(no-story)`).
  - `renovate.json` gets `commitMessageSuffix: "(no-story)"`.
- **Verification:**
  | Command | Result |
  |---|---|
  | `echo "feat(api): x" | pnpm commitlint` | exit 1 (story-id) |
  | `echo "feat(api): add thing (S-R0-033)" | pnpm commitlint` | exit 0 |
  | `echo "chore(repo): update dependencies (no-story)" | pnpm commitlint` | exit 0 |
  | `git commit --allow-empty -m "fix: stuff"` | rejected by the hook ("husky - commit-msg script failed"), no commit created |
  | `staged unformatted `.ts` run through `pnpm lint-staged`` | file rewritten to `export const a = { b: 1, c: 2 };` |
  | `pnpm lint / format:check` | exit 0 after a follow-up formatting commit |
  | `secret scan on staged diff` | clean |
- **Acceptance criteria:** AC1 PASS — lint-staged formatted the staged file (run directly, then unstaged and removed) · AC2 PASS — `fix: stuff` rejected by the real commit-msg hook · AC3 PASS — the `(no-story)` message passes
- **Deviations:** Follow-up commit `deca262` (`build(repo): format commitlint config (S-R0-033)`) because Prettier flagged `commitlint.config.js`; the lint-staged globs from the story do not cover `.js` files. From this commit on every commit in this repository runs the hooks, so commits must be made with Node 24 and pnpm on `PATH` (use `mise exec -- git commit` or an activated mise).
- **Follow-ups for the founder:** Your own commits now run the hooks: make sure `pnpm` and Node 24 are on `PATH` for git (activate mise in your shell, or a `.husky/init.sh` can be added later). Commit subjects must end with `(S-Rn-NNN)` or `(no-story)`.

### History
- 2026-12-02 — record migrated from the old execution log
