# Third-party skills

Copied unchanged except for a LICENSE file added to each folder. Both sources are MIT.

| Skills | Source | Commit | Use here |
|---|---|---|---|
| 60fps-animation, accessible-animation, ascii-animation, glassmorphism, gsap-web, lottie-animation, micro-interaction, page-transition-animation, svg-animation | https://github.com/iart-ai/web-animation-skills | ed3a045 | Web page motion (the site and the app) |
| breakdown, graph, map-route, minimal-graphics, stick-figure, zachdfilms | https://github.com/maverickmaltin/claude-animate-skills | 69c7117 | Explainer videos (MP4), for marketing; not for page code |

Notes:
- `map-route` sends place names to free OpenStreetMap servers. `zachdfilms` needs a Higgsfield connector.
- The video skills need Python, Playwright and ffmpeg on your machine.
- On the site, `accessible-animation` and `60fps-animation` are the ones that apply to every change: anything that moves on its own stops under reduced motion, and only opacity and transforms animate.
- To update one, copy the folder again from its source and change the commit above.
