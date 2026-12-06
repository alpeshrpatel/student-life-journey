# CLAUDE.md

Student Life Journey: a relocation companion for students (pnpm monorepo on Cloudflare Workers). The code is being built story by story; the current phase is in the progress log. Setup and commands are in `README.md`, the plan under `docs/plan/`.

## Progress Log (start here)

[`PROGRESS_LOG.md`](PROGRESS_LOG.md) is the single source of truth: active release, in-flight PRs, blockers, human tasks and decisions that need the founder, changelog. `docs/BOARD.md` was merged into it.
- Read it before starting work.
- The blocks between `GENERATED` markers are written by `python3 docs/plan/tools/tracker.py render`; never edit them by hand. Edit the rest by hand for decisions, notes and the changelog.
- Keep it a summary. Detail lives in the story file (section 12, Execution record), the ledger `docs/plan/EXECUTION_LOG.md`, and `docs/human-tasks/` (one guide per task only a person can do).

## Skills and plugins: when to use which

The design system (Wayfarer tokens, ADR-0036, `docs/plan/07_UX_DESIGN_SYSTEM.md`; it replaced Tide on 2026-12-06) and the story acceptance criteria always win over any skill. A skill that disagrees gets noted in the story's section 12, not obeyed. Full source list: [`.claude/skills/THIRD_PARTY.md`](.claude/skills/THIRD_PARTY.md).

| Situation | Use | Notes |
|---|---|---|
| Writing or changing code (`apps/*`, `packages/*`) | `ponytail` plugin (Full mode is the default; `/ponytail off` to pause) | Smallest complete change, reuse before adding, a check for new logic. Never trims a story's acceptance criteria, validation, security or accessibility, and keeps the layering that `pnpm depcruise` enforces. Mark deliberate shortcuts `shortcut: <limit>, <when to upgrade>`. |
| Reviewing a diff or a PR for bloat as well as bugs | `/ponytail-review`; `/ponytail-audit` for the whole repo (report only) | Complements `/code-review`; run one or both before asking for a merge. |
| A screen in `apps/web` or `apps/site` looks generic or "AI-made" | `unslop` plugin, **Polish mode only** | Keep the Wayfarer tokens and fonts, copy meaning and component set; fix spacing, icons, copy and details. Do not let it pick a new palette, fonts or a hero image, and do not run its story-video step. |
| Designing a new visual or reshaping a layout | `frontend-design` skill | Tokens still apply. `resources-page` for anything under `/resources`. |
| Anything that moves | `accessible-animation` and `60fps-animation` (always), then `micro-interaction`, `svg-animation` or `page-transition-animation` | Only opacity and transforms; stops under reduced motion; `apps/site` size limits and "home ships no script" stand. |
| Marketing videos (MP4) | `breakdown`, `graph`, `map-route`, `minimal-graphics`, `stick-figure`, `zachdfilms` | Only when the founder asks for a video. Not for page code. |
| Do not use here | `gsap-web`, `lottie-animation`, `ascii-animation`, `glassmorphism` | They add libraries or looks the design system rules out (Wayfarer's parchment and leather materials, no script on the home page). Ask the founder first. |

Considered and not added: `hallmark` (its floor bans the eyebrow and tracked-capital labels that `--text-eyebrow` uses, and it builds standalone pages with its own themes) and `@lucasmarkes/hairline` (decorative pointer-driven illustrations; the design system says no illustrations in the app, and the bundle is already over budget). Reopen if the founder wants either.

## Notes

- Product changes are stories in `docs/plan/stories/`; commit once per **feature** (a group of related stories that deliver one outcome), not once per story; the subject names the feature and ends with `(S-Rn-NNN, S-Rn-NNN)` or `(no-story)`, plus one record commit per feature. Keep PRs small and feature-shaped.
- Problems people face go in `docs/CHALLENGES.md`, ideas in `docs/IDEAS.md` (challenge → idea → story). Talk them through there (dated notes, keep the person's words, no personal details) and write a story only when the founder asks. Each file's "Rules for agents" apply.
- Executor workflow: `docs/plan/EXECUTOR_PROMPT.md`, `.claude/commands/run-stories.md`; story tracker: `python3 docs/plan/tools/tracker.py`.
- The executor changes the tracker, the ledger and `PROGRESS_LOG.md`'s generated blocks only through `tracker.py`, writes each story's section 12 (Execution record, kept current) and human-task guides, and never edits a story's sections 1 to 11.
