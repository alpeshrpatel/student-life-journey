# Third-party skills

Copied unchanged except for a LICENSE file added to each folder. Both sources are MIT.

| Skills | Source | Commit | Use here |
|---|---|---|---|
| 60fps-animation, accessible-animation, ascii-animation, glassmorphism, gsap-web, lottie-animation, micro-interaction, page-transition-animation, svg-animation | https://github.com/iart-ai/web-animation-skills | ed3a045 | Web page motion (the site and the app) |
| breakdown, graph, map-route, minimal-graphics, stick-figure, zachdfilms | https://github.com/maverickmaltin/claude-animate-skills | 69c7117 | Explainer videos (MP4), for marketing; not for page code |

| frontend-design | Anthropic's `frontend-design` skill (Apache 2.0, `LICENSE.txt` in the folder) | not pinned | Visual design guidance for new UI |
| resources-page | Written for this repo | n/a | Rules for `/resources` in `apps/site` |

Checked against upstream on 2026-12-05: all 15 copied skills match the current heads of both sources (`ed3a045`, `69c7117`) byte for byte.

## Plugins (project scope)

Declared in `.claude/settings.json`; Claude Code asks each person to trust them the first time a session opens in this repo. Nothing is copied into the repo.

| Plugin | Source | License | Use here |
|---|---|---|---|
| ponytail | https://github.com/DietrichGebert/ponytail | MIT | Smaller diffs and leaner reviews (`/ponytail`, `/ponytail-review`, `/ponytail-audit`, `/ponytail-debt`) |
| unslop | https://github.com/heydamir/unslop | CC-BY-4.0 (keep the credit in any copy) | Polish pass on screens that look AI-made |

Notes:
- ponytail runs small Node hooks (Node must be on `PATH`) and writes a local task ledger under `~/.config/ponytail/`. It sends nothing off the machine unless you set a webhook URL; leave that empty. Update with `claude plugin update ponytail@ponytail`.
- unslop can screenshot a live site and render story videos; both need Playwright and ffmpeg and are not used here. Update with `claude plugin update unslop@heydamir`.
- If you also installed either plugin for yourself (user scope), nothing breaks; Claude Code uses one copy.

- `map-route` sends place names to free OpenStreetMap servers. `zachdfilms` needs a Higgsfield connector.
- The video skills need Python, Playwright and ffmpeg on your machine.
- On the site, `accessible-animation` and `60fps-animation` are the ones that apply to every change: anything that moves on its own stops under reduced motion, and only opacity and transforms animate.
- To update one, copy the folder again from its source and change the commit above.
