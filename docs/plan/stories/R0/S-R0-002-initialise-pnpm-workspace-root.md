# S-R0-002 — Initialise pnpm workspace root

**Status:** DONE · done · commit `bd5e8e5974` · PR https://github.com/alpeshrpatel/student-life-journey/pull/2   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R0 |
| Epic | Repo Foundation |
| Type | infra |
| Size | S (≤2 h) |
| Priority | P0 |
| Depends on | S-R0-001 |
| Blocks | S-R0-003, S-R0-004, S-R0-005 |
| Executor tier | Tier-1 — configuration files with exact content |
| Platforms | backend, web |
| Parallel-safe with | S-R0-011, S-R0-036, S-R0-039 |

## 1. Why
Every later story runs `pnpm` commands from the root. This story creates the workspace, pins the toolchain and sets the strict TypeScript base.

## 2. Context pack
- Relevant docs: `docs/plan/adr/ADR-0010-monorepo-and-tooling.md`; `docs/plan/04_REPO_STRUCTURE_AND_CONVENTIONS.md` §2, §10.
- **Files to read first:** `.gitignore` (confirm it exists).
- **Files to create:** `package.json`, `pnpm-workspace.yaml`, `.node-version`, `.npmrc`, `mise.toml`, `.editorconfig`, `tsconfig.base.json`, `LICENSE`, `renovate.json`.
- **Files to modify:** none.
- **Files you must NOT touch:** `legacy/**`, `docs/**`.
- Env vars / config: none.

## 3. Design notes
- `package.json` (exact, versions verified 2026-11-14; TypeScript is pinned to the 6.0 line because `typescript-eslint` does not accept 7.x yet):

```json
{
  "name": "student-life-journey",
  "private": true,
  "license": "UNLICENSED",
  "type": "module",
  "packageManager": "pnpm@12.18.0",
  "engines": { "node": ">=24 <25" },
  "scripts": {
    "dev": "pnpm --parallel --filter @slj/api --filter @slj/web dev",
    "build": "pnpm --filter @slj/web build && pnpm --filter @slj/api build",
    "typecheck": "pnpm -r --if-present typecheck",
    "test": "pnpm -r --if-present test"
  },
  "devDependencies": {
    "typescript": "~6.0.0",
    "vitest": "^4.1.12"
  }
}
```

- `pnpm-workspace.yaml`: `packages: ["apps/*", "packages/*"]`.
- `.node-version`: `24.22.3`. `mise.toml`: `[tools]` with `node = "24.22.3"` and `pnpm = "12.18.0"`.
- `.npmrc`: `engine-strict=true` and `auto-install-peers=true`.
- `.editorconfig`: UTF-8, LF, 2-space indent, final newline, trim trailing whitespace.
- `tsconfig.base.json`: exactly the block in `04_REPO_STRUCTURE_AND_CONVENTIONS.md` §10.
- `LICENSE`: `Copyright (c) 2026 Student Life Journey. All rights reserved.`
- `renovate.json`: `{ "$schema": "https://docs.renovatebot.com/renovate-schema.json", "extends": ["config:recommended"], "schedule": ["before 6am on monday"], "packageRules": [{ "matchUpdateTypes": ["major"], "enabled": false }] }`.
- Edge cases: (1) if `typescript@~6.0.0` does not resolve, see §9; (2) `apps/` and `packages/` do not exist yet: `pnpm install` must still succeed.

## 4. Steps
1. Create the nine files → `ls package.json pnpm-workspace.yaml tsconfig.base.json` lists all three.
2. `corepack enable && pnpm install` → exits 0 and writes `pnpm-lock.yaml`.
3. `pnpm exec tsc --version` → prints `Version 6.0.x`.
4. Commit: `build(repo): initialise pnpm workspace root (S-R0-002)`.

## 5. Acceptance criteria
- AC1: Given a clean clone, when running `pnpm install --frozen-lockfile`, then it succeeds on Node 24.
- AC2: Given the root, when running `pnpm typecheck` and `pnpm test`, then both exit 0 (no packages yet).
- AC3 (negative): Given Node 20, when running `pnpm install`, then it fails with an engine error.

## 6. Tests to write
N/A — configuration only.

## 7. Verification commands
```bash
node -v            # expected: v24.x
pnpm -v            # expected: 12.18.0
pnpm install --frozen-lockfile && pnpm typecheck && pnpm test   # expected: exit 0
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR/.env.example updated if relevant
- [ ] Safety rules (spec §23) not violated

## 9. Stop conditions
- `typescript@~6.0.0` or `vitest@^4.1.12` cannot be installed: stop and report the versions npm offers (claim V-26 in `13_ASSUMPTIONS_RISKS.md`). Do not move to TypeScript 7.

## 10. Rollback / undo note
`git revert` the commit; delete `node_modules/`.

## 11. Out of scope
ESLint and Prettier (`S-R0-003`); any package or app.

## 12. Execution record

_Migrated from the old execution log on 2026-12-02. Entries written from now on follow the template in `docs/plan/EXECUTOR_PROMPT.md` (section G)._

- **Result:** DONE
- **When:** 2026-11-20T21:00Z · **Tier / size:** 1 / S · **Branch:** `exec/batch-01-r0`
- **Code commit:** `bd5e8e5974` — `build(repo): initialise pnpm workspace root (S-R0-002)`
- **Size of change:** 10 files changed, 997 insertions(+); main areas: repo root config, `pnpm-lock.yaml`
- **What changed:**
  - Created `package.json`, `pnpm-workspace.yaml`, `.node-version`, `.npmrc`, `mise.toml`, `.editorconfig`, `tsconfig.base.json`, `LICENSE`, `renovate.json` with the content given in the story.
  - Installed Node 24.22.3 and pnpm 12.18.0 locally through mise (the machine had Node 22) and ran `pnpm install`, which resolved TypeScript 6.0.3 and Vitest 4.1.12 and wrote `pnpm-lock.yaml`.
- **Verification:**
  | Command | Result |
  |---|---|
  | `node -v` / `pnpm -v` (mise, Node 24) | v24.22.3 / 12.18.0 |
  | `pnpm install --frozen-lockfile` | exit 0 |
  | `pnpm exec tsc --version` | Version 6.0.3 |
  | `pnpm typecheck` / `pnpm test` | exit 0 ("No projects matched the filters", as expected) |
  | `pnpm install` under Node 22 in a clean copy | fails with `ERR_PNPM_UNSUPPORTED_ENGINE` |
  | secret scan on staged diff | `exit=1` (clean) |
- **Acceptance criteria:** AC1 PASS — frozen-lockfile install exit 0 on Node 24.22.3 · AC2 PASS — typecheck and test exit 0 · AC3 PASS — Node 22 install fails with the engine error (after the deviation below)
- **Deviations:** pnpm 12 ignores `engine-strict` in `.npmrc`, so AC3 failed with only the specified files (Node 22 installed without error). Added `engineStrict: true` to `pnpm-workspace.yaml` (the tool's current option location). `.npmrc` still has the two specified lines.
- **Follow-ups for the founder:** your machine's default Node is 22.2.0; use `mise` (`mise install`) or `mise exec --` so Node 24.22.3 and pnpm 12.18.0 are active. Planner: story S-R0-002 should list `engineStrict: true` in `pnpm-workspace.yaml` (added under Plan issues).

### History
- 2026-12-02 — record migrated from the old execution log
