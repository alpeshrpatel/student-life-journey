# Home animation: "From pin to porch"

Owner: founder (Amar), brief of 2026-12-09. Decision record: [ADR-0037](../adr/ADR-0037-home-hero-animation.md).

**Concept line:** one pin becomes your new front door. A pin drops, its route draws, the route grows into streets, the map tilts and a skyline rises with real city photos in its windows, the windows become your plan, the plan folds into a front door that opens on Boston, and the door frame shrinks back into the pin. One take, no cuts.

## Rules (from the brief, enforced by code or tests)
- 12 s loop at 120 BPM (24 beats, 6 bars of 4). Something moves on every beat; nothing holds longer than 0.5 s (`test/hero-scene.test.mjs`).
- The last frame equals the first (seam test). No crossfades: every change is a transform, opacity or clip-path morph of one object into the next.
- Only Tide tokens (ink, ground, surface, accent teal, urgent amber) and Archivo (900 against 400). No glows, particles, shake, RGB split, gradients or bouncy easing: easing is exponential or a critically damped spring.
- Headline, wordmark and button are real text outside the animation and always readable and clickable. The stage is `aria-hidden` and clipped to its own box.
- Real credited photos from the city set, inside the motion: New York, Seattle and Los Angeles in the windows, Boston through the door. Credits sit under the stage and link to Commons.
- Reduced motion: the still frame (door open on Boston) with a Play button. Off screen, in a hidden tab or after Pause, the loop stops.

## Storyboard (beat = 0.5 s; "→" means the same object changes shape)

| Bar | Beat | Time | What happens | Photo |
|---|---|---|---|---|
| 1 Hook | 1 | 0.0 | The pin (shrunk from the last door) drops onto the flat map | — |
| | 2–4 | 0.5–1.5 | The route draws from the pin in three legs to the amber destination ring | — |
| 2 Kinetic type | 5–8 | 2.0–3.5 | "Pack" · "light." · "Land" · "ready." stamp one a beat; the underline draws under "ready." | — |
| 3 Shape morph | 9 | 4.0 | Route → the first streets | — |
| | 10–11 | 4.5–5.0 | Horizontal streets fan out, then vertical ones | — |
| | 12 | 5.5 | Blocks appear between the streets | — |
| 4 2D → 3D | 13 | 6.0 | The camera tilts the map into 3D | — |
| | 14–16 | 6.5–7.5 | Towers rise in three rows; the three front towers are teal with amber roofs | — |
| 5 Strongest bar | 17–19 | 8.0–9.0 | One window opens per beat in the front towers | New York, Seattle, Los Angeles |
| | 20 | 9.5 | The windows grow as the camera pushes in | same |
| 6 UI moment | 21 | 10.0 | Windows → the rows of the "Move plan · Boston" card; the map flattens back | — |
| | 22 | 10.5 | Rows tick: first month booked, transit card, bank account | — |
| Lockup | 23 | 11.0 | Card → front door; wordmark and button stamp; the door swings open | Boston |
| | 24 | 11.5 | Still frame (reduced motion and server render), then door frame → pin, ready for beat 1 | Boston |

Phone (under 760 px) has its own 9:16 composition from the same timeline: a shorter route, a 4 × 4 grid, 7 towers and a taller card. The hero script picks it with `matchMedia`.

## Where it sits: under the flight card
The founder liked the old hero too (2026-12-09: "Can we have both", then "have the flight animation above because that's more catchy"). So the CSS-only move-plan card from ADR-0035 opens Home again, with the h1 "Your whole move, in one plan.", on the dotted world map (`src/components/move-plan.astro`), and this animation is the next section, its headline an h2. The files keep the name "hero" from when it opened the page; the loop only plays while it is on screen. It tells what the site does: four example routes, DEL → New York first, each with its destination's photo, departure-board tiles, a plane on the arc, days to go, a month's cost and tasks ticking off. It has its own Pause (a checkbox, no script), stops under a resting pointer and stands still under reduced motion. Routes and photos: `home.pass` in `src/content/site.ts`.

## Where things live
| File | What |
|---|---|
| `apps/site/src/components/hero/scene.ts` | The timeline: `seek(t, layout)`, both compositions, easing. Pure, no DOM |
| `apps/site/src/components/hero/pin-to-porch.tsx` | Preact component: renders the still frame on the server, runs the loop, Pause/Play |
| `apps/site/src/components/hero/mount.ts` | The page's one script: hydrates the component |
| `apps/site/src/components/home-hero.astro` | Headline, button, credits, stage layout and styles |
| `apps/site/src/content/hero.ts` | Card words, button labels, which photos |
| `apps/site/test/hero-scene.test.mjs` | Loop seam, a move every beat, still frame, only transform/opacity/clip |
| `apps/site/e2e/site.spec.ts` | Plays, pauses, stops off screen, reduced-motion still, button clickable |

## Changing it
- Words: `src/content/site.ts` (`home.title`, one entry per stamped word) and `src/content/hero.ts`. Moving the headline? Check the Deploy smoke texts (`build.test.mjs` checks them).
- Photos: any cover in `public/cities/` with a credit in `photo-credits.json`. Look at the frame after a swap.
- Timing: edit `scene.ts`, run `node --test test/hero-scene.test.mjs`, then render frames and look at every one.

## Rendering frames and the video

The current beat frames (desktop and phone contact sheets) and the 1080p60 MP4 are in [`docs/media/home-hero/`](../../media/home-hero/).
From `apps/site`, after `pnpm build` and serving `dist/` (for example `python3 -m http.server 4400 --directory dist`):

```
node scripts/render-hero.mjs frames http://localhost:4400 /tmp/hero   # 24 desktop + 24 phone PNGs
node scripts/render-hero.mjs video  http://localhost:4400 /tmp/hero   # 1920x1080 60 fps MP4 with sound
```

The video samples 3 subframes per frame and blends them with ffmpeg `tmix` (motion blur), and builds the soundtrack with `OfflineAudioContext`: a kick on every beat, a riser through bars 5 and 6, a hit on each scene change. It needs ffmpeg and the Playwright Chromium; nothing it makes ships with the site.
