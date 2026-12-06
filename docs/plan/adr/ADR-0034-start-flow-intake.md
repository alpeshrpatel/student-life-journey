# ADR-0034 — Start flow: route by flags, five quick questions, name and email without an account

**TL;DR**
1. Onboarding is now a three-part start flow: pick the route on flag-and-photo tiles, answer five one-tap questions, then give an optional name and email. A "plan ready" screen sits between it and the dashboard.
2. The five answers are saved as `relocation_profile.intake` (JSON). The email is saved as `profile.contact_email`. No account, no password: the guest session from ADR-0033 still owns the plan.
3. Budgets are no longer asked at the start. The housing budget is asked on the Housing screen, and the API no longer refuses "still searching" without one.
4. Founder request, 2026-12-05 ("starting page with more modern feel … country flags … 5 simple questions … My plan with name and email, not login strictly … cool display as dashboard"). Business calls below are Claude's, open to the founder.
5. Reversal cost M: the old wizard is in git history; `intake` and `contact_email` are nullable, so dropping the flow loses no data.

| Field | Value |
|---|---|
| Status | Accepted (2026-12-05), business calls pending founder review |
| Deciders | Founder (scope), Claude (the calls marked "call") |
| Supersedes | The three-step wizard of S-R1-071 (route and date, money and housing, transport) |
| Related | ADR-0033 (open access), `docs/research/reloc-to-landed-feature-spec.md` D3, D8, D10; design reference `docs/design/start-flow/` |

## Decision
- **Route.** Twelve destination tiles (India, UAE, Singapore, Turkey, United States, Canada, Australia, United Kingdom, Germany, Ireland, New Zealand, Netherlands) with a flag (`country-flag-icons`, MIT) and a self-hosted photo. Picking a country offers its popular cities plus "Not decided yet". "Somewhere else" takes any typed place, for either end. Moving within one country is allowed (call).
- **Five questions**, one per screen, answered with one tap:
  purpose (Education, Work, Family, Starting a business, A fresh start), work (job offer, looking, own business, full-time student, not working), who (solo, partner, family, friends), takeoff (within a month, 1–3, 3–6, 6+ months, or an exact date), and money set aside (under $5k, $5k–15k, $15k–50k, over $50k, not sure). "Your answers" lists them with Edit.
- **Arrival date.** A takeoff window becomes an estimated date (21, 60, 135 or 240 days out) flagged `arrivalEstimated: true`; the plan-ready screen says so and points to Settings for the exact date (call).
- **Name and email.** Both optional. The name becomes `profile.displayName` and wins over the sign-in name on the dashboard greeting. The email is stored only; nothing is sent yet (call: sending needs an email provider, see the human task).
- **Plan ready** (`/welcome`): the destination photo, a plane flying the route, days until landing, open task count, the first thing to do, and the answers it was built from. Then "Open my dashboard".
- **Motion:** the boarding pass fills in (codes rise, the plane crosses once), tiles zoom gently on hover, the plane arcs once on the plan-ready screen. Opacity and transforms only, all of it off under reduced motion.

## Business calls (Claude's, 2026-12-05; change any of them)
- **No visa routes, processing times, costs or XP.** The product boundary (no legal or financial advice, spec D3/D8) stands, so no question option names a visa and the plan-ready screen shows dates and tasks, not fees.
- **Money bands are in US dollars** for everyone, so the bands mean the same thing across countries. They only size money tips; nothing is converted.
- **Budgets moved out of the start.** Monthly budget and housing budget were the slowest questions and the commonest drop-off reason in the ReLoc review; Housing asks when it needs it.
- **Transport preference** defaults to public transit and is changed in Settings.
- **Photos** are Unsplash (free licence, credits in `docs/design/start-flow/CREDITS.md`), 640 and 1280 px WebP in `apps/web/public/destinations/`, because the CSP only allows our own images.

## Consequences
- Migration `0015_start_flow_intake` adds `relocation_profile.intake` and `profile.contact_email`; it applies on merge.
- The plan does not use the five answers yet; they are saved for the next stories (tasks by purpose and work situation, family tasks, money tips by band).
- The privacy notice must mention the optional contact email before public launch (with the guest-session line from ADR-0033).
- `docs/human-tasks/chore-choose-email-provider.md` covers sending the plan by email.

## Follow-up (2026-12-06): the answers now shape the plan

The five answers change which steps a plan holds. `packages/domain/src/planning/intake-templates.ts` holds 15 steps with conditions (`PURPOSE_STUDY`, `WORK_OFFER`, `WORK_HUNTING`, `WORK_BUSINESS`, `WITH_OTHERS`, `SOLO`, `FUNDS_TIGHT`, `SHORT_NOTICE`). They are kept apart from the baseline templates so the baseline counts and keys do not move, and someone with no answers gets exactly the baseline plan (the context hash is unchanged for them). The steps are things to find out, ask for or write down; none is visa, legal, tax or investment advice, and a test scans the copy for those words. Changing the answers later (Settings does not edit them yet) re-runs the same reconcile, so untouched steps appear or are dismissed.
