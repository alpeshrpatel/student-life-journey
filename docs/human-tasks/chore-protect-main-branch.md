---
id: chore-protect-main-branch
title: Protect the main branch on GitHub
kind: chore
status: open
priority: soon
lead: 10 minutes
unblocks: safe merging (nothing red can reach main)
---

# Protect `main`

**Why:** the deploy workflow ships whatever lands on `main`. Branch protection makes CI (`verify`) a gate, so a failing branch cannot be merged by accident. The executor never merges; you do, so this protects you.

## Steps
1. GitHub → the repository → Settings → Branches → Add branch ruleset (or classic rule) for `main`.
2. Require a pull request before merging. Approvals can stay at 0 (you are the only reviewer).
3. Require status checks to pass: select **verify** (the job in `.github/workflows/ci.yml`).
4. Block force pushes and branch deletion.
5. Do not add `CODEOWNERS` requirements: the file has no owner by decision (2026-12-01).

## How you know it is done
Try `git push origin HEAD:main` from a scratch branch: it is rejected. A PR with a red `verify` cannot be merged.

## Undo
Delete the ruleset.

## When finished
Set `status: done` in this header, then run `python3 docs/plan/tools/tracker.py render`.
