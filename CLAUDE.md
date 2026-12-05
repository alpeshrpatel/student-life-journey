# CLAUDE.md

Student Life Journey: a relocation companion for students (pnpm monorepo on Cloudflare Workers). The code is being built story by story; the current phase is in the progress log. Setup and commands are in `README.md`, the plan under `docs/plan/`.

## Progress Log (start here)

[`PROGRESS_LOG.md`](PROGRESS_LOG.md) is the single source of truth: active release, in-flight PRs, blockers, human tasks and decisions that need the founder, changelog. `docs/BOARD.md` was merged into it.
- Read it before starting work.
- The blocks between `GENERATED` markers are written by `python3 docs/plan/tools/tracker.py render`; never edit them by hand. Edit the rest by hand for decisions, notes and the changelog.
- Keep it a summary. Detail lives in the story file (section 12, Execution record), the ledger `docs/plan/EXECUTION_LOG.md`, and `docs/human-tasks/` (one guide per task only a person can do).

## Notes

- Product changes are stories in `docs/plan/stories/`; commit once per **feature** (a group of related stories that deliver one outcome), not once per story; the subject names the feature and ends with `(S-Rn-NNN, S-Rn-NNN)` or `(no-story)`, plus one record commit per feature. Keep PRs small and feature-shaped.
- Problems people face go in `docs/CHALLENGES.md`, ideas in `docs/IDEAS.md` (challenge → idea → story). Talk them through there (dated notes, keep the person's words, no personal details) and write a story only when the founder asks. Each file's "Rules for agents" apply.
- Executor workflow: `docs/plan/EXECUTOR_PROMPT.md`, `.claude/commands/run-stories.md`; story tracker: `python3 docs/plan/tools/tracker.py`.
- The executor changes the tracker, the ledger and `PROGRESS_LOG.md`'s generated blocks only through `tracker.py`, writes each story's section 12 (Execution record, kept current) and human-task guides, and never edits a story's sections 1 to 11.
