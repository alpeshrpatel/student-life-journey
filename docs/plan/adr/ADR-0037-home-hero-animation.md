# ADR-0037 — Home's "From pin to porch" animation (Preact, one script) under the flight-card opening

**TL;DR**
1. Home's second section is a 12-second loop at 120 BPM (it was built as the hero; the founder later put the flight card first, see 4): a pin drops, its route draws, the route becomes a street grid, the map tilts and a skyline rises with city photos in its windows, the windows become a plan card that ticks off, the card folds into a front door that opens on Boston, and the door shrinks back into the pin. The headline "Pack light. Land ready." stamps a word a beat.
2. Home now ships **one script**: this animation's Preact component and its loop. All motion is a pure `seek(t)` (`apps/site/src/components/hero/scene.ts`) called from `requestAnimationFrame`; it writes only transform, opacity and clip-path.
3. **Preact, not React.** The founder's brief asked for "a React component". React (about 140 KB) did not fit the 80 KB Home budget then. Preact gives the same model (JSX, hooks) in about 13 KB. Update 2026-12-09: the founder removed every size limit, and the test that forbade React with it, so swapping to React is now an import change in two files.
4. Founder decision, 2026-12-09 ("Add this Animation in the Home page background", with a full brief). It first took the hero slot from the CSS-only move-plan card (ADR-0035). The same day the founder asked to keep both, then to put the flight card first "because that's more catchy": the card (`components/move-plan.astro`, on the dotted world map, a photo for each destination) opens Home with the h1, and this animation follows it with "Pack light. Land ready." as an h2. Reversal cost S: drop the section and take `index.html` out of `test/script-pages.json`.

| Field | Value |
|---|---|
| Status | Accepted (2026-12-09) |
| Deciders | Founder |
| Supersedes | ADR-0035's "Home ships no script" (its move-plan card still opens Home) |
| Related | ADR-0031 (first-party scripts), ADR-0035 (website pages), `docs/plan/site/HOME_HERO.md` (storyboard and rules) |

Numbered 0037 because 0036 was used by the Wayfarer theme PR (#45), which closed without merging.

## Context
The founder wants the front door to make a visitor feel "I can actually move there" in one watch, with real photos (CLAUDE.md, Images). The brief fixes the concept, the beat grid, the palette (Tide tokens: ink, ground, surface, teal accent, amber) and the font (Archivo only). It asks for a pure `seek(t)` driven by `requestAnimationFrame`, separate desktop 16:9 and phone 9:16 compositions, a still frame under reduced motion with a visible pause button, and the hero's JS size stated. A real 3D tilt and shape morphs between a pin, a card and a door are not practical in CSS keyframes alone, which is why the site stayed script-free until now.

## Decision
- **One pure function.** `seek(t, layout)` returns every part's transform, opacity and clip-path. No keyframes, no timers, nothing carried between frames. The same sum draws the loop, the server's still frame, reduced motion and the frame renders.
- **Server-rendered still frame.** Astro renders the component (no client directive, so no island script) at beat 23: the door open on Boston, next to the wordmark and button. Only what that frame shows is in the HTML; the rest of the city is added after the script runs, so the page stays light and the window photos load late. The loop starts from that frame, so there is no jump.
- **Units that scale.** The stage is 100 × 100 em with 1em = 1cqw, so one set of numbers fits every width. Phones see a 100 × 72 window on the middle of the scene; both layouts share the still frame, so the server render is right on both.
- **Words stay put.** The headline, wordmark and button are real text outside the stage. The loop only moves them a little (a stamp on the beat). The stage is `aria-hidden`, clipped to its box and never overlaps them (an e2e test clicks the button through the middle).
- **Stops itself.** Off screen (IntersectionObserver), in a hidden tab, on Pause, and under reduced motion (it shows the still frame and offers Play).
- **Size.** With both animations Home is about 90 KB (27 KB gzipped). There is no size limit any more (founder, 2026-12-09); the 80 → 96 KB budget this section first recorded is gone. The hero alone was about 75 KB: HTML 24 KB, CSS 23 KB, JS 27.4 KB (hero 14.0 KB, Preact 10.9 KB, hooks 2.5 KB; about 11 KB gzipped). Home-only components use global styles with unique class names, which saved about 7 KB of scoped-style attributes. `motion.css` (How it works' scroll motion) is now imported by that page only.

## Consequences
- `test/script-pages.json` lists `index.html`. The CSP is unchanged: the script is a module file from this site.
- Photo credits link to Wikimedia Commons from Home too; `build.test.mjs` allows that host everywhere.
- `scripts/render-hero.mjs` renders one frame per beat and a 1920 × 1080 60 fps MP4 with a soundtrack for review and social; nothing it makes ships with the site.
- The kinetic headline never hides a word, so the brief's "word by word" is a stamp, not a reveal; that keeps it readable at every moment.
- The fixed beat structure gives the plan card and the lockup half a bar each, not the full bar the other techniques get.
