# Ideas

New ideas for Student Life Journey, before they become stories. This file is for thinking out loud: capture an idea in one line, talk it through, and turn it into a story only when it is clear and wanted.

Many ideas start as a problem someone faced. Those problems live in [`CHALLENGES.md`](CHALLENGES.md); an idea that solves one names it (C-NN).

**Flow:** challenge (`CHALLENGES.md`) → idea (this file) → story (`docs/plan/stories/`) → built by `/run-stories`.

**How an idea moves**

1. **Capture**: add a line to *Quick capture*. Rough is fine.
2. **Talk it through**: ask Claude "let's talk about IDEA-NN" (or about a quick-capture line). The idea gets an ID, a row in the index and a section under *Idea details*; each conversation adds dated notes there.
3. **Shape**: once the problem, the shape and the open questions are settled, the status becomes `shaped`.
4. **Story**: when you say "turn IDEA-NN into a story", the story is written in `docs/plan/stories/Rn/`, added to the tracker, and its ID is recorded here. From then on the story file is the source of truth and `/run-stories` can build it.

**Statuses:** `new` · `discussing` · `shaped` · `story S-Rn-NNN` · `parked` (moved to the parking lot) · `dropped` (say why)

**What does not go here**

| If it is… | It goes in |
| --- | --- |
| An idea that should wait for a usage signal | [`docs/plan/14_PARKING_LOT.md`](plan/14_PARKING_LOT.md), with its trigger |
| A decision you need to make now | `PROGRESS_LOG.md`, section 2 "Decisions needed" |
| Something wrong in an existing story or plan document | [`docs/plan/PLAN_ISSUES.md`](plan/PLAN_ISSUES.md) |
| A task only a person can do | [`docs/human-tasks/`](human-tasks/README.md) |

**Rules for agents**

- The executor never builds from this file. Only stories are built.
- Keep the founder's words. Add notes under the idea's *Discussion* with the date; do not rewrite earlier notes.
- Check an idea against the refused list in `14_PARKING_LOT.md` §3 and the product boundary in `02_PRODUCT_STRATEGY.md`, and say so if it conflicts.
- Use the next free `IDEA-NN` number; never reuse one.

---

## Quick capture

One line each. Rough is fine; it gets an ID when we talk it through.

From the ReLoc review ([`research/competitor-relocapp.md`](research/competitor-relocapp.md), 2026-12-03):

- G1 Start without signing up: plan kept on the device, "Save your plan" signs in — **built 2026-12-05 as open access** (guest session on the server, ADR-0033); "Save your plan" still to come. Decisions for G2 to G6 and more: [`research/reloc-to-landed-feature-spec.md`](research/reloc-to-landed-feature-spec.md)
- G2 Concierge answers cite an official source and a "verified on" date
- G3 "Before you leave home" task pack, starting with India (police clearance, apostille, NRE/NRO, forex, tax residency)
- G4 After-landing official tasks (SSN/SIN, state ID, health enrolment) that open the nearest official office
- G5 Deeper city guides (tenant rights, healthcare enrolment, ID numbers, transit cards) whose facts become tasks
- G6 Official rent benchmark next to the housing verdict (needs a decision: guide rules say "never rent estimates")

From the app upgrade brief (2026-12-09, Claude's suggestions, not yet discussed with the founder):

- G7 Deadline alerts for visa steps: count back from the arrival date (biometrics, permit approval, flights) and remind before each
- G8 Document vault: attach a scan or photo to each Documents item, kept on the device
- G9 State and province rule changes (rent caps, licence swaps, minimum wage) beside the national ones
- G10 Cost of living per city from official sources, next to the housing verdict (see G6)
- G11 Arrival-day mode: one screen on landing day with the entry record, SIM, transfer and first-night address. *Built 2026-12-21 as a Dashboard card on arrival day and the day before: emergency number as a phone link, three notes kept on the device, a link to the first 24 hours. The entry record is not built.*
- G12 Before-you-leave packs per origin country, starting with India (extends G3)

---

## Index

| ID | Idea | Solves | Why it matters | Priority | Status | Updated |
| --- | --- | --- | --- | --- | --- | --- |

Priority: `now` · `soon` · `later`

---

## Idea details

<!-- Copy this template for each idea that is being discussed.

### IDEA-NN — Short name

- **Status:** new | discussing | shaped | story S-Rn-NNN | parked | dropped
- **Priority:** now | soon | later
- **Raised:** YYYY-MM-DD
- **Solves:** C-NN (from `CHALLENGES.md`), or "none yet"

**Problem.** Who has it, when, and what it costs them today.

**Why it matters.** Why this is necessary, and why now.

**Rough shape.** What we might build. Smallest useful version first.

**Fits the plan?** Release it belongs to, related stories, ADRs or parking-lot items, and any conflict with the product boundary.

**Open questions.**
- …

**Discussion.**
- YYYY-MM-DD — …

**Next step.** Keep discussing · shape it · write the story · park it · drop it.

-->
