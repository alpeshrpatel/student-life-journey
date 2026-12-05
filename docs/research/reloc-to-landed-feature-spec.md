# From ReLoc to Landed: feature decisions and specs

Written 2026-12-05. Inputs: the ReLoc study (`reloc-feature-study.md`), Landed's plan (`docs/plan/02_PRODUCT_STRATEGY.md`, `14_PARKING_LOT.md`), and the story list on `main` (R1 to R3).

## 0. The rule behind every decision
ReLoc is a **visa-and-paperwork** planner for people choosing a country. Landed is a **land-and-live** companion for students and early-career movers who already know where they are going. Landed's plan refuses visa, legal and financial advice (02 §1 anti-personas). So:

- **Adopt** what builds trust or speed whatever the product: no sign-up wall, sources with dates, deep links.
- **Adapt** what fits our phases (Decide, Prepare, Arrive, Settle, Live) once the visa angle is taken out.
- **Reject** what turns us into an immigration tool, a marketplace, or a game.

## 1. Decision table

| # | ReLoc feature | Decision | Landed version | Existing work | Release | Size |
|---|---|---|---|---|---|---|
| D1 | Plan before sign-up | **Adopt** | Guest plan on the device, claimed at sign-in | Onboarding S-R1-071, offline cache S-R2-003 | R2 (first) | M |
| D2 | Source and "last checked" on every figure | **Adopt** | `SourceChip` on every content item and template | New | R2 (first) | S |
| D3 | Visa roadmap, fees, processing times | **Reject** | Official-links card per country, with no figures | New (small) | R2 | S |
| D4 | Documents checklist | **Adapt** | `DOCUMENTS` task category in the plan, with no visa specifics | Templates S-R1-008 | R2 | S |
| D5 | Relocation budget | **Adapt** | "Move-in money" view: housing move-in cash plus editable one-off lines | Housing S-R1-024/025, PL-04 | R2 | M |
| D6 | Countdown, % ready, next milestone | **Keep plan, adjust** | Readiness block plus a "Next milestone" label | S-R2-009..011 | R2 | S (delta) |
| D7 | 3 recommended tasks | **Already have** | Ranked top-4 with reasons (S-R1-020). No change | S-R1-020/072 | done | none |
| D8 | XP and 10 achievements | **Reject XP, adapt** | 5 phase badges only, no points | Readiness S-R2-011 | R2 | S |
| D9 | Pilot AI assistant | **Already have, adjust** | Concierge cites sources and can *suggest* a task (you confirm) | S-R1-055/058/080, PL-25 | R2 | M |
| D10 | One-sentence intake | **Adapt** | "Tell us your move" box fills the wizard, you confirm each field | Wizard S-R1-071, intent router S-R1-050 | R2 | M |
| D11 | Voice input | **Reject for now** | Park (PL-28) | none | later | none |
| D12 | First 90 days (paid at ReLoc) | **Adopt, free** | Extend the plan past 7 days: "First 30 days" and "First 90 days" packs | Templates S-R1-008, city guides S-R3-008..010 | R2 | M |
| D13 | City Explorer (56 cities) | **Keep plan** | Places now, city guides in R3, with D2 dates | S-R1-079, S-R3-008..010 | R3 | none |
| D14 | Country Finder | **Reject** | Our users have already chosen | none | none | none |
| D15 | Two plans in parallel | **Reject** | Park (PL-29) until people ask to compare cities | none | later | none |
| D16 | Change your mind, Past plans | **Adapt** | Changing destination archives the old plan read-only | Reconciliation S-R1-011 | R2 | S |
| D17 | Moving within your country | **Already have, verify** | Domestic persona Maya; check templates skip international tasks | S-R1-008/009 | R1 check | S |
| D18 | Movers directory with quotes | **Reject** | Resources page links only; marketplace stays parked (PL-26) | S-R2-063..072 | none | none |
| D19 | Move together (shared plan) | **Park** | Read-only share link later, with invites | S-R3-013 | R3+ | none |
| D20 | Reminders that know your plan | **Keep plan** | Due this week digest, ordered by rank | S-R2-035..037 | R2 | none |
| D21 | Leaving-India kit | **Adapt** | Origin-country "Before you leave" pack, India first | Templates | R2 | S |
| D22 | 10 languages | **Keep plan** | es and zh in R3; Hindi via PL-21 trigger | S-R3-030..032 | R3 | none |
| D23 | Deep links `/start?to=CA` | **Adopt** | `/app/start?to=<city id>` prefills the wizard from site CTAs | Site S-R2-056/057 | R2 | S |
| D24 | Paywall on settle-in guides | **Reject** | All guidance free; any paid tier sells convenience later | GTM | none | none |
| D25 | Heavy page (10 font families) | **Avoid** | One variable font, 200 kB bundle limit enforced | S-R1-091 | R1 | S |

Net result: **10 new stories** (D1, D2, D3, D4, D5, D10, D12, D16, D21, D23; D3, D4 and D21 share content work), **3 adjustments** to planned stories (D6, D8, D9), **1 check** (D17), and **7 rejections or parks**.

## 2. Specs for the new work (story-ready)

### D1 · Guest plan before sign-up
- **Why:** ReLoc's biggest conversion trick. Our "aha" (02 §TL;DR) is ranked priorities within 90 s. A sign-in screen before that costs us people.
- **Behaviour:**
  1. A signed-out visitor who taps "Start" on the landing page goes through the wizard without an account.
  2. The domain plan builder (`packages/domain`, pure code) runs **in the browser** and shows the dashboard with a "Guest" banner: "Save your plan: sign in so it's on all your devices".
  3. The guest plan is kept in IndexedDB (key `guestPlan:v1`) for 30 days.
  4. On sign-in, the client posts the guest profile once to `POST /api/v1/onboarding/claim` (idempotency key from S-R1-016). The server rebuilds the plan from the profile (never trusts client tasks), then the client deletes the local copy.
  5. Guests cannot use the concierge, places or housing save. Each shows a sign-in prompt, not an error.
- **Acceptance:** first dashboard under 90 s with no network after the page loads; claim creates exactly one plan even if called twice; signed-out redirect rule (Dec 3 decision) still sends `/app` to landing unless a guest plan exists.
- **Risk:** age attestation (S-R1-032) must be asked in the guest wizard too.

### D2 · Source chip with "last checked" date
- **Data:** add `sources?: { label: string; url: string; checkedAt: ISODate }[]` to task templates (`packages/domain/src/templates`), resources entries and later city guides.
- **UI:** `SourceChip` component in `packages/ui`: favicon-free text pill "Official · campus.edu · checked 12 Nov 2026". Amber if `checkedAt` is older than 180 days, with the text "may be out of date".
- **Check:** a CI script fails if any template with a fact (number, fee, deadline) has no source, and lists entries older than 365 days.
- **Acceptance:** every task detail with a link shows a chip; axe passes; chip text is translatable.

### D3 · Official links card (instead of a visa roadmap)
- One card per **destination country** on the Plan screen: links to the government immigration site, student visa page, tax ID page and emergency number, each with a D2 chip.
- **No** fees, processing times or eligibility text. Fixed footer: "Landed doesn't give visa or legal advice. Check the official site."
- Content in `packages/domain/src/content/countries/<cc>.ts`, starting with US, CA, UK, DE, AU (our likely routes).

### D4 · Documents tasks
- New task category `DOCUMENTS` in the Prepare phase: passport valid for the whole stay, admission or offer letter (printed and offline), proof of funds as required by your institution, health insurance card, immunisation record, digital copies in a safe place, and 4 passport photos.
- Each task says *why* and links the official source (D2). International-only tasks are skipped when origin country equals destination country (see D17).

### D5 · Move-in money
- **Screen:** new card on Dashboard and a section in Housing: "Cash you need before day 30".
- **Lines:** housing move-in cash (from the existing calculator, read-only), flights, first-week food, SIM and phone, transit pass, bedding and kitchen starter, and buffer (default 10%). Each line is editable and can be zero.
- **Logic** in `packages/domain` (pure, uses the Money value object S-R1-001), in the profile's currency. Shows total and "vs your budget": Comfortable / Tight / Short, using the existing affordability rules.
- **Guardrail:** no advice on loans, banks or investments (PL-05 stays parked).
- **Why now:** pulls a slice of PL-04 forward because it's the number students fear most (Aarav and Maya personas) and ReLoc leads with it.

### D10 · "Tell us your move" intake
- A single text box above the wizard: "I'm moving from Pune to Phoenix on Aug 10 for my master's".
- Parse with a **deterministic parser first** (city autocomplete S-R1-031, date parsing), then the AI intent router only for leftovers. It fills the fields, highlights them, and the person confirms. Nothing is saved without the confirm button.
- Works without AI: if the model is off, the parser alone fills what it can.
- **Acceptance:** 20 golden sentences in the eval harness (S-R1-062) reach ≥ 90% correct fields.

### D12 · First 30 and First 90 days (free)
- Extend the plan's Settle and Live phases with dated tasks: local ID or tax number, bank account, local SIM switch, health insurance enrolment, transit card, register with a clinic, renters insurance, first rent paid, set up a budget review, join one campus or local group.
- Each task is due relative to arrival date (+3, +7, +14, +30, +60, +90) and fits the existing ranking (S-R1-007).
- City-specific links and offices come with R3 city guides. Until then tasks link to the country page (D3).
- **Why free:** it's the part ReLoc charges for and the part students need most. It's our clearest edge.

### D16 · Past plans
- When destination or arrival date changes enough to rebuild the plan, the old plan is kept read-only under Settings → Past plans, with completed tasks carried over when the same template exists in the new plan.
- Uses the existing reconciliation (S-R1-011); adds an `archived_at` column on `plan`.

### D21 · "Before you leave" pack by origin country
- Optional tasks when origin is a supported country, starting with India: international roaming or eSIM, tell your bank you're travelling, forex card or cash for week one, unlock your phone, attested degree copies, offline copies of everything.
- **No** NRE/NRO, tax residency or remittance advice (regulated). Link official sources only.

### D23 · Deep links from the site
- Landing page city tiles link to `/app/start?to=<placeId>&from=<optional>`. The wizard prefills and skips the filled step. Unknown ids are ignored silently.

## 3. Adjustments to stories already planned
- **S-R2-011 (readiness block):** add "Next milestone: <phase name>" and the 5 phase badges (D8). No points, no streaks.
- **S-R1-055 / S-R1-080 (concierge):** answers that state a fact must show a D2 chip; add a "Add as task" button on suggested steps that opens a confirm dialog (narrow version of PL-25; the concierge still never writes data itself).
- **S-R2-057 (landing page):** borrow ReLoc's structure: one-line promise, "Start, no sign-up" button (D1), 3-step how it works, honest FAQ, disclaimer.
- **S-R1-091 (bundle budget):** enforce now; we're at about 255 kB gzip against 200 kB. Route-level splitting first.

## 4. Check right now (D17)
Run the plan builder with origin and destination in the same country and confirm no international tasks appear (passport, visa, forex). If they do, it's a bug fix inside R1.

## 5. Suggested build order
1. D17 check and D25 bundle split (R1 hygiene).
2. D2 Source chip, then D4 Documents and D3 Official links (same content work).
3. D1 Guest plan (biggest conversion lever).
4. D12 First 30/90 days.
5. D5 Move-in money.
6. D10 One-sentence intake, D16 Past plans, D21, D23.
7. Adjustments in section 3 as their stories come up.

## 6. Decisions only Amar should confirm
- **D1 guest mode** changes the Dec 3 rule (signed-out goes to landing). This spec keeps that rule and only adds the guest path from "Start".
- **D5 pulls part of PL-04 forward** ahead of its usage trigger.
- **D12 free forever** sets a pricing stance for later.
Everything else follows the existing plan's own rules.
