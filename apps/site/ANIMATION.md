# Opening animation: brief and rules

For whoever builds the animation at the top of the home page (until 2026-12-05 the landing page, now at `/how-it-works`). The page structure is done; this
space is reserved for you.

## What to build

A short, eye-catching opening animation about the product's idea: a student moving to a new city
finds out what to do next. It plays above the headline "Know what to do next." The design is
Wayfarer (ADR-0036, since 2026-12-06): a lighter parchment leaf in a gilt frame, oxblood for the
route and the button, gilt for the destination. The stage's `--landed-*` colours point at the tokens.

## Where it goes

| You own                                   | You do not change                                                                   |
| ----------------------------------------- | ----------------------------------------------------------------------------------- |
| Everything in `src/components/animation/` | Every other file. If you need a change outside the folder, ask in your pull request |

Start in `src/components/animation/opening-animation.astro`. The page already renders it. Add more
files to the same folder if you need them.

Keep these as they are, because tests depend on them: no props, the `data-slot="opening-animation"`
attribute, and the stage as that element's direct child.

## Size

| Screen width     | Stage shape | Example size                                                             |
| ---------------- | ----------- | ------------------------------------------------------------------------ |
| 560 px and wider | 1072 : 432  | 1072 × 432 px on a 1280 px screen; about 720 × 290 px on a 768 px screen |
| Below 560 px     | 350 : 320   | 350 × 320 px on a 390 px phone; about 320 × 293 px on a 360 px phone     |

Design for both shapes. The stage scales between them, so use vector art or percentage positions,
not fixed pixel positions.

## Rules the page enforces

| Rule                                                                                                             | Why                                                                                 | Checked by                                   |
| ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------- |
| CSS and inline SVG only. No JavaScript, animation library, Lottie, video, `<canvas>` or SVG `<animate>` elements | The page ships no script (S-R2-057), and SVG's own animation ignores reduced motion | `test/build.test.mjs`                        |
| The un-animated styles are a complete still picture                                                              | With reduced motion on, `site.css` switches every CSS animation off                 | Review: turn on "reduce motion" and look     |
| HTML, CSS and inline SVG for the whole home page stay within 60 KB. About 32 KB is used today                    | Slow phone networks                                                                 | `test/build.test.mjs`                        |
| Nothing loads from another host; no `data:` fonts                                                                | Content-Security-Policy in `public/_headers`                                        | `test/build.test.mjs`, `e2e/landing.spec.ts` |
| Colours come from the design tokens                                                                              | One source: `apps/web/src/styles/tokens.css`                                        | Review                                       |
| It does not push or resize the content around it                                                                 | The headline must not jump                                                          | `e2e/landing.spec.ts` (stage size)           |

## Rules to follow

- **Length:** finish within 5 seconds and rest on the still picture. Anything longer, or looping,
  needs a visible pause control (WCAG 2.2.2).
- **No flashing** more than three times a second.
- **Accessibility:** while the animation is decoration, keep `aria-hidden="true"` on the stage. If
  it says something the page does not say elsewhere, remove that attribute and give it
  `role="img"` with an `aria-label`.
- **Words:** avoid text inside the animation. If you add any, it follows `src/content/landing.ts`
  and the claims rules in `docs/plan/11_GO_TO_MARKET.md` §3 and §13: nothing invented, nothing the
  app cannot do yet (no offline, listings or price claims).
- **No illustrations of people or stock photos** (S-R2-057).
- **Prefer** animating `transform` and `opacity`.

## The rest of the page

Everything below your stage already moves as the visitor scrolls: `src/styles/motion.css`. Leave
that file alone. Your animation is the one that plays by itself at the start, so give it room: the
example plan below it fills in during the first second. The header stays on screen while scrolling.
If you link motion to scrolling inside the stage, note that `overflow: hidden` there makes the stage
its own scroll area; use `overflow: clip`.

## Colours

| Token                                       | Value                | Use                                                                      |
| ------------------------------------------- | -------------------- | ------------------------------------------------------------------------ |
| `--color-ground`                            | `#F2F5F4`            | The page around the stage                                                |
| `--color-surface`                           | `#E6ECEA`            | The stage background                                                     |
| `--color-ink`                               | `#1D2B2A`            | Dark lines and shapes                                                    |
| `--color-accent`                            | `#226A66`            | The route and movement                                                   |
| `--color-urgent` with `--color-urgent-edge` | `#E0A53A`, `#8F5F06` | The destination only. Amber is too faint alone, so give it the dark edge |

## Run and check

From the repository root (Node 24, pnpm 12):

```bash
pnpm install
pnpm dev:site                      # http://localhost:4321
pnpm --filter @slj/site test       # build, content and budget checks
pnpm --filter @slj/site e2e        # sizes, accessibility, headers (once: pnpm --filter @slj/web exec playwright install chromium)
pnpm format && pnpm lint && pnpm typecheck
```

Commit as `feat(site): add opening animation (S-R2-057)`; the commit hook requires the story ID.

## Before it goes live

The site is not deployed until the repository variable `DEPLOY_SITE` is `true`. Until your work
lands, the stage is an empty tinted panel. To publish the page without it, set
`openingAnimation: false` in `src/content/landing.ts` and update the matching tests.
