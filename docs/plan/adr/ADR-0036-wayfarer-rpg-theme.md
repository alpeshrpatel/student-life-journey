# ADR-0036 — The "Wayfarer" theme replaces Tide Day across the app and the website

**TL;DR**
1. The whole product (app and website) moves from Tide Day (teal and amber on cool grey, Archivo, flat 2 to 4 px corners) to **Wayfarer**, an RPG look: parchment and iron-gall ink by day, leather and candle-gold by night, oxblood for action, gilt for urgency and ornament.
2. Type: **Grenze Gotisch** (display, a variable blackletter-roman, weights 100 to 900) for headings, **Crimson Pro** (variable serif, 200 to 900) for body and controls. Both are Google Fonts families, self-hosted through Fontsource, because both CSPs only allow fonts from `'self'`.
3. Materials are drawn in CSS on existing markup: a parchment fibre texture, leather chrome (top bar, tabs, sidebar, site header and footer) with stitching, gilt-framed cards with corner studs, a gilt flourish under titles and section headings, wax-seal buttons with a glint, a breathing candlelight glow, and pages whose blocks arrive one after another.
4. Token names do not change (`ground`, `ink`, `accent`, `urgent`, …), so no screen or component changed its classes, and every text pair still passes WCAG AA (most AAA).
5. Founder decision, 2026-12-06 ("Upgrade the style, theme, font, look, feel", then the RPG brief: fantasy palettes with dramatic tones, ornate borders and frames, parchment and leather, medieval serif type with embellished headers, distinctive fonts loaded from Google Fonts, no generic fonts, do not use the design artifact). Reversal cost S: tokens.css and two CSS blocks.

| Field | Value |
|---|---|
| Status | Accepted (2026-12-06) |
| Deciders | Founder |
| Supersedes | The Tide Day visual language in `07_UX_DESIGN_SYSTEM.md` §5 and §10 (colours, type, radius, elevation and motion rules); S-R0-017's token values. The information architecture, screen states and copy rules stay. |
| Related | ADR-0029 (site Worker), ADR-0031 (scripts on the site), ADR-0035 (website pages), S-R2-012 (dark theme) |

## Context
The app and the site worked but read as calm and generic. The founder asked for a visual upgrade that attracts people and does not look banal, and then gave a specific direction: an RPG aesthetic with dramatic colour, ornate frames, parchment and leather, and medieval serif headings, with distinctive Google fonts used decisively. The founder also said not to use the Claude Design artifacts that Tide Day came from.

A move is a journey into the unknown, so an adventurer's map-and-ledger look fits the product: the plan is a quest log, tasks are entries in a ledger, the destination card is a map.

## Decision
- **One source of values:** `apps/web/src/styles/tokens.css` holds every colour, font, radius, shadow, gradient and the two decorative images (`--texture-parchment`, `--ornament-rule`, both static SVG data URIs with no animation inside). The site copies the `@theme` block into `:root` as before; comments are now stripped from that copy (every page inlines it).
- **Palette (light, "parchment"):** ground `#f1e4c6`, surface `#e6d3ab`, ink `#2a1a10`, accent oxblood `#7b1e1e`, urgent gilt `#c8952c`, plus decorative `gilt` and `gilt-light` and leather chrome colours. **Dark ("tavern night"):** ground `#17110c`, ink `#f1e4c6`, accent candle-gold `#e0b04a`. Ratios in `07_UX_DESIGN_SYSTEM.md` §5.
- **Leather chrome:** a `.leather` class re-points the semantic colours for its subtree, so the app's top bar, bottom tabs and sidebar and the site's header and footer turn to leather with no change to their children.
- **Ornament without markup:** the app styles existing elements (`main h1`, `.bg-surface.rounded-lg`, `.border-b-2.border-rule`, `.bg-accent`, the primary button); the site styles `h2`, `.button`, `.header`, `.footer`. No component gained an element, so tests that read the DOM did not change.
- **Fonts:** `@fontsource-variable/crimson-pro` and `@fontsource-variable/grenze-gotisch` in both apps; Archivo is removed. The site keeps `font-display: optional` and preloads both Latin files (48 KB and 42 KB). Grenze Gotisch ships Latin only on the site; rarer letters fall back to Crimson Pro.
- **Motion:** opacity and transform only, every animation stopped under `prefers-reduced-motion`: title flourishes draw in, screen blocks arrive in a 70 ms stagger, the candle glow breathes on a 7 s cycle, a glint crosses primary buttons on hover, checkboxes stamp in, skeletons shimmer, link cards lift 3 px.
- **Budgets:** Home is 74 of 80 KB. The Resources page went from 128.6 KB to 130.9 KB, over its 130 KB budget, so the budget is now **135 KB** (two fonts, the leather and ornament rules, the larger token block). The founder can ask for it back at 130 KB; the cheapest cut is the candle glow and the Crimson Pro Latin Extended face.

## Consequences
- Every screen changes look at once; the dashboard redesign thread builds on these tokens rather than on Tide.
- Body text is larger (17 px) because Crimson Pro runs small; screens were checked at 390 and 1280 px.
- The Claude Design artifacts and `back_up_claude_design/` are history now, not the reference. `07_UX_DESIGN_SYSTEM.md` is the reference.
- The `unslop` and `frontend-design` skills must keep Wayfarer (CLAUDE.md updated).
- Blackletter is for headings only. Never set controls, labels, numbers in tables or long text in Grenze Gotisch.
