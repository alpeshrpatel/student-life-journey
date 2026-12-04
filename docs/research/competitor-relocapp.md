# Competitor review: ReLoc (relocapp.com)

- **Reviewed:** 2026-12-03, from the public website only (no app install, no paid plan).
- **Pages read:** `/destinations`, `/` (with pricing), `/cities/toronto`, `/how-it-works`, `/organisations`.
- **Caveat:** facts are what their pages say; nothing is independently verified. Re-check before quoting publicly.
- **Use:** gaps below are candidates for [`docs/IDEAS.md`](../IDEAS.md). Nothing here is decided.

## 1. What ReLoc is

| | ReLoc |
| --- | --- |
| Tagline | "Move Anywhere. Settle Faster." |
| Audience | Anyone moving abroad or to a new city (work, study, family, business visas); domestic moves too. Not student-specific |
| Coverage | 56 city guides in 10 countries (US 16, Canada 10, Australia 9, Germany 8, UAE 5, UK 4, Ireland, NZ, Netherlands, Singapore 1 each), plus Turkey routes without guides |
| Platforms | iOS, Android, web app (`/start`) |
| Languages | 10: English, Hindi, Punjabi, Gujarati, Tamil, Telugu, Malayalam, Tagalog, Spanish, Arabic |
| Pricing | Free (1 plan, AI 10 questions a day) · Elite US$9.99/month or $59.99/year · Elite Plus $19.99/month or $129.99/year (two plans side by side) · Move Pass $34.99 once for 3 months (domestic moves) |
| B2B | "ReLoc for employers and universities": one invite link, users can opt in to share progress. Pricing not shown |
| Trust | Every fact links to an official source with a "Last verified" date. No user numbers, reviews or press shown |

**Product features:** no-sign-up start (one sentence, voice or four questions) · Country Finder (top 5 countries from passport, goals, budget) · visa roadmap per route with timeline and official sources · document checklist with progress · full move budget (visa, flights, deposits, setup; every line editable) · countdown dashboard · AI assistant "Pilot" (talk or type, answers with official links, adds tasks) · weekly reminders · family/partner plan sharing · two plans compared side by side · after-landing guides (ID number, bank, phone, health cover, lease, licence) with office phone numbers and a map · City Explorer (suburbs, schools, hospitals, transport) · three movers per move type with a pre-filled email · origin-country kit ("Leaving India": police clearance, apostille, NRE/NRO accounts, remittance, tax residency).

**City guide (Toronto):** 12 sections in four stages (Decide, Arrive, Settle, Thrive), 68 sourced facts: city at a glance, local laws, airport to downtown, customs, after-arrival checklist, transit and fares, using a foreign licence, neighbourhoods and tenant rules (standard lease, rent increase cap, tenant board), schools, healthcare enrolment, ID number and bank rights, driving, jobs and credential recognition, universities, newcomer support services, and **rent by area** from official statistics (CMHC). Generic, not personalised; "Plan my move to Toronto" leads into the app.

## 2. What we already do better

| Our strength | ReLoc |
| --- | --- |
| Real monthly cost and move-in cash for **any listing the user pastes** (R1) | Budget is a city-level estimate; no per-listing maths |
| Housing scam checks and risk checklist (R1) | Nothing on scams |
| First 24 hours that **works offline** (R2), late-arrival rules (R1) | No offline mode mentioned |
| Essential places near **your** address (R1) | City-level explorer |
| Built for students: first lease, tight budget, arriving alone | Broad audience; visas and families first |
| Free and private: no data sale, no ads, partners never change rankings | Subscription; partner policy only for one link |
| Calm, finite plan: at most four priorities | Not comparable from the website |

Keep these at the front of positioning (`11_GO_TO_MARKET.md` §3).

## 3. What we are missing, and how we could add it

Fit: **fits** (inside our plan and boundary) · **partly** (needs a narrower version) · **conflicts** (needs a founder decision because it touches the product boundary or a refused item).

### Worth doing soon

| # | Gap | Why it matters for us | How we could add it | Fit | Plan today |
| --- | --- | --- | --- | --- | --- |
| G1 | **Start without signing up** | They promise "No sign-up, no card" and a first plan in 2 minutes. We ask for Google sign-in first, which costs activation (our aha target is 90 seconds) | Guest onboarding: answers and plan kept on the device; "Save your plan" signs in with Google and moves it to the account | fits | Not planned; sign-in comes first (R0) |
| G2 | **Answers with official sources** | Their AI and every guide fact link to an official source with a date. Trust is our wedge too | Concierge cites a source link and "verified on" date when it states a fact; reuse the city-guide content (`sourceUrl`, `verifiedOn`) as its fact base | fits | City guides have sources (S-R3-008); the concierge does not cite |
| G3 | **"Before you leave home" checklist** | Our main persona (Aarav, Pune → Phoenix) has origin-country jobs: police clearance, apostille, NRE/NRO bank accounts, remittance limits, forex card, tax residency | Origin-country task pack (start with India), each task with an official link and no advice; added to the plan's "Before arrival" phase | fits | Plan is destination-only |
| G4 | **After-landing official tasks with the office near you** | They list ID number, bank, phone, health cover, lease and licence with office numbers and a map | Turn the destination's official steps (SSN/SIN, state ID, health enrolment, transit card) into baseline tasks; add "official office" as a place category so the task opens the nearest one | partly (PL-24 parks new place categories) | Baseline tasks exist (R1); offices are not a place category |
| G5 | **Deeper city guides** | Their guides have 12 sections; ours are planned around the first week | Extend the guide schema with tenant rights (lease template, deposit and rent-increase rules, tenant board), healthcare enrolment, ID numbers, transit cards, newcomer services. Facts flow into tasks ("Apply for your SSN"), which they do not do | fits | S-R3-008 to 010 (five cities, first-week focus) |
| G6 | **City rent benchmark from official data** | They show rent by area from CMHC. A benchmark makes our listing verdict stronger: "this rent is 30% above the official average for this area" | Show the official average (CMHC in Canada, HUD Fair Market Rents in the US, ONS in the UK) next to the housing verdict, with source and date. Never our own estimate | partly: our guide rules say "never rent estimates"; official, dated statistics are a different thing, so the rule needs a founder decision | Not planned |

### Worth doing later

| # | Gap | How we could add it | Fit | Plan today |
| --- | --- | --- | --- | --- |
| G7 | Full move budget (visa fees, flights, deposits, first-month setup; every line editable) | Grow the housing move-in cash into a "Move budget" screen: one-time and monthly, with the user's own numbers | fits | PL-04 money planner (trigger T-03) |
| G8 | Voice input for the assistant | Browser speech-to-text in the concierge box | fits | PL-38 (trigger: 5% of weekly users ask) |
| G9 | Indian languages (Hindi, Tamil, Telugu…) | Our first persona is Indian; consider Hindi before Simplified Chinese | fits | Spanish and Chinese in R3; Hindi parked (PL-21) |
| G10 | Share the plan with a parent or roommate | Read-only share link the student creates and can revoke; no parent accounts | partly (parent portal is PL-23; parents are an anti-persona) | Not planned |
| G11 | University invite links | Link that pre-fills campus, city and arrival window for a cohort; **no** progress dashboard for the university | partly (university dashboards are refused; "they share a link" is allowed in `11_GO_TO_MARKET.md` §6) | Partnerships share a plain link |
| G12 | Weekly "what's due this week" reminder | Weekly digest notification | fits | Notifications in R2 |
| G13 | Mobile apps in the stores | — | fits | R2 to R3 (Capacitor) |
| G14 | City Explorer before choosing where to live (areas, transport, hospitals) | Neighbourhood view for students choosing an area | conflicts unless data is official and has no safety claims | PL-16 neighbourhood intelligence |

### Probably not for us

| Gap | Why not |
| --- | --- |
| Visa roadmaps and Country Finder | Immigration advice and "where should I move" are outside our boundary (anti-persona in `02_PRODUCT_STRATEGY.md` §1); students already know their destination. A document **checklist** with official links (see G3) is the safe part |
| Two plans compared side by side | Our users have one move; the housing compare covers the real choice |
| Movers directory | Students rarely hire movers; luggage shipping could be a task with official carrier links if users ask |
| Monthly subscription | Our model is a one-time Arrival Pass (H1) and labelled partner links (H2). Their one-time Move Pass ($34.99) suggests a one-time price can work |

## 4. Suggested order

1. **G1 guest start** and **G2 sourced answers**: they help activation and trust for every user, now, in R1.
2. **G3 leaving-home pack** and **G4 official after-landing tasks**: these matter most for our main persona and fit the plan's phases.
3. **G5 deeper guides** and **G6 rent benchmark**: build them with the R3 city guides, so content, tasks and housing share one sourced fact base.
4. The rest wait for their parking-lot triggers or user requests.

Decisions needed from the founder: G6 (are official rent statistics allowed next to the verdict?), G10 (any sharing with parents?), G11 (university links without dashboards?).
