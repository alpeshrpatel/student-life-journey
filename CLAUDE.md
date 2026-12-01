# CLAUDE.md

Student Life Journey: a relocation companion for students (pnpm monorepo on Cloudflare Workers). The code is being built story by story; the current phase is in the progress log. Setup and commands are in `README.md`, the plan under `docs/plan/`, the board in `docs/BOARD.md`.

## Progress Log (start here)

[`PROGRESS_LOG.md`](PROGRESS_LOG.md) is the single entry point for what is done, in progress, blocked and next. It also serves as the TODO list.
- Read it before starting work.
- Update it in the same change as the work: move the item's status, add a dated Changelog line, add new TODOs.
- Keep it a summary; detailed specs and logs stay where it links to them.

## Notes

- Product changes are stories in `docs/plan/stories/`; commit subjects end with `(S-Rn-NNN)` or `(no-story)`.
- Executor workflow: `docs/plan/EXECUTOR_PROMPT.md`, `.claude/commands/run-stories.md`; story tracker: `python3 docs/plan/tools/tracker.py`.
- The executor edits only the tracker and `docs/plan/EXECUTION_LOG.md` in the plan, and does not touch `docs/BOARD.md`.
