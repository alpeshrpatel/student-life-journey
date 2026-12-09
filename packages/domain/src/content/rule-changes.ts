import type { IsoDate } from "../relocation/types.js";
import type { GuideCountry } from "./countries.js";
import type { SourceLink } from "./guide-types.js";

export type RuleStatus = "IN_EFFECT" | "UPCOMING" | "BLOCKED";
export type RuleAudience = "STUDY" | "WORK" | "FAMILY" | "EVERYONE";

export interface RuleChange {
  id: string;
  country: GuideCountry;
  /** The day the change applies (or applied). */
  effective: IsoDate;
  status: RuleStatus;
  audience: readonly RuleAudience[];
  title: string;
  /** What changed, in two plain sentences at most. Facts from the source, no advice. */
  summary: string;
  /** The government's own page. */
  source: SourceLink;
  /** A second page, e.g. a university notice of a court ruling the government has not posted. */
  alsoSee?: SourceLink;
}

const src = (label: string, url: string, checkedAt: IsoDate = "2026-12-09"): SourceLink => ({
  label,
  host: new URL(url).hostname.replace(/^www\./, ""),
  url,
  checkedAt,
});

/**
 * Rule changes that affect people moving, each read from its source on the date in `checkedAt`.
 * Newest first per country. Add a change only with an official source; when a court or a later
 * rule changes one, update its status rather than deleting it, so people see what happened.
 */
export const RULE_CHANGES: readonly RuleChange[] = Object.freeze([
  {
    id: "us-ds-rule-vacated",
    country: "US",
    effective: "2026-09-15",
    status: "BLOCKED",
    audience: ["STUDY"],
    title: "Fixed stay dates for F-1 and J-1 students: struck down",
    summary:
      "A DHS rule replaced 'duration of status' with fixed admission dates of up to four years from 15 September 2026. A federal court in Massachusetts vacated it on 16 November 2026, so duration of status applies again.",
    source: src(
      "Final rule (Federal Register)",
      "https://www.federalregister.gov/documents/2026/07/17/2026-14439/establishing-a-fixed-time-period-of-admission-and-an-extension-of-stay-procedure-for-nonimmigrant",
    ),
    alsoSee: src(
      "Court ruling explained (Stanford Bechtel International Center)",
      "https://immigration.stanford.edu/news/duration-status-final-rule-vacated-federal-court",
    ),
  },
  {
    id: "us-h1b-weighted",
    country: "US",
    effective: "2026-02-27",
    status: "IN_EFFECT",
    audience: ["WORK"],
    title: "H-1B lottery now favours higher wage levels",
    summary:
      "From the FY 2027 registration season, H-1B registrations are selected with a weighted process that gives better odds to higher-paid, higher-skilled jobs instead of a plain random draw.",
    source: src(
      "Weighted selection final rule (Federal Register)",
      "https://www.govinfo.gov/content/pkg/FR-2025-12-29/pdf/2025-23853.pdf",
    ),
  },
  {
    id: "us-h1b-100k",
    country: "US",
    effective: "2025-09-21",
    status: "BLOCKED",
    audience: ["WORK"],
    title: "$100,000 H-1B payment: extended, but not collected",
    summary:
      "A proclamation requires a $100,000 payment for many new H-1B petitions and was extended to 21 September 2027. A federal court vacated the policy that collects it on 8 June 2026, so it is not being collected while the appeal runs.",
    source: src(
      "Proclamation (The White House)",
      "https://www.whitehouse.gov/presidential-actions/2025/09/restriction-on-entry-of-certain-nonimmigrant-workers/",
    ),
    alsoSee: src(
      "Extension and court order explained (Yale OISS)",
      "https://oiss.yale.edu/news/presidential-proclamation-extends-h-1b-100000-fee-policy-fee-remains-blocked-by-court-order",
    ),
  },
  {
    id: "us-interview-waiver",
    country: "US",
    effective: "2025-10-01",
    status: "IN_EFFECT",
    audience: ["EVERYONE"],
    title: "Most visa applicants now need an in-person interview",
    summary:
      "Interview waivers are limited to a few categories and renewals, and only for people applying in their country of nationality or residence. Book your consulate appointment early.",
    source: src(
      "Interview waiver update (travel.state.gov)",
      "https://travel.state.gov/content/travel/en/News/visas-news/interview-waiver-update-sept-18-2025.html",
    ),
  },
  {
    id: "ca-2026-cap",
    country: "CA",
    effective: "2026-01-01",
    status: "IN_EFFECT",
    audience: ["STUDY"],
    title: "Fewer study permits in 2026",
    summary:
      "Canada expects to issue up to 408,000 study permits in 2026, 155,000 of them for new arrivals, with 309,670 application spaces under the cap.",
    source: src(
      "2026 allocations under the student cap (IRCC)",
      "https://www.canada.ca/en/immigration-refugees-citizenship/news/notices/2026-provincial-territorial-allocations-under-international-student-cap.html",
    ),
  },
  {
    id: "ca-grad-pal",
    country: "CA",
    effective: "2026-01-01",
    status: "IN_EFFECT",
    audience: ["STUDY"],
    title: "Master's and PhD students no longer need a PAL",
    summary:
      "Master's and doctoral students at a public designated learning institution do not need a provincial or territorial attestation letter with their study permit application.",
    source: src(
      "2026 allocations under the student cap (IRCC)",
      "https://www.canada.ca/en/immigration-refugees-citizenship/news/notices/2026-provincial-territorial-allocations-under-international-student-cap.html",
    ),
  },
  {
    id: "ca-spouse-owp",
    country: "CA",
    effective: "2025-01-21",
    status: "IN_EFFECT",
    audience: ["STUDY", "FAMILY"],
    title: "Spouse work permits only for some students",
    summary:
      "Open work permits for spouses of students are limited to those in master's programmes of 16 months or more, doctoral programmes and some professional programmes.",
    source: src(
      "Temporary resident targets (IRCC)",
      "https://www.canada.ca/en/immigration-refugees-citizenship/corporate/transparency/committees/cimm-dec-04-2025/temporary-resident-target.html",
    ),
  },
  {
    id: "gb-graduate-18m",
    country: "GB",
    effective: "2027-01-01",
    status: "UPCOMING",
    audience: ["STUDY", "WORK"],
    title: "Graduate visa cut to 18 months",
    summary:
      "Graduate visa applications from 1 January 2027 give 18 months instead of two years for bachelor's and master's graduates. PhD graduates keep three years.",
    source: src("Graduate visa (GOV.UK)", "https://www.gov.uk/graduate-visa"),
  },
  {
    id: "gb-english-b2",
    country: "GB",
    effective: "2026-01-08",
    status: "IN_EFFECT",
    audience: ["WORK"],
    title: "Higher English level for work visas",
    summary:
      "Skilled Worker, Scale-up and High Potential Individual applicants now need English at level B2, up from B1. Some people extending an earlier B1 permission are excepted.",
    source: src(
      "English language levels (GOV.UK)",
      "https://www.gov.uk/government/publications/english-language-requirement-levels-for-immigration-applications/english-language-requirement-levels-for-immigration-applications",
    ),
  },
  {
    id: "au-vac-2500",
    country: "AU",
    effective: "2026-07-01",
    status: "IN_EFFECT",
    audience: ["STUDY"],
    title: "Student visa charge rises to AUD 2,500",
    summary: "The Student visa application charge went up from AUD 2,000 to AUD 2,500.",
    source: src(
      "Student visa charge increase (Study Australia)",
      "https://www.studyaustralia.gov.au/en/Agent-Hub/agent-news-index/student-visa-application-charge-increase",
    ),
  },
  {
    id: "au-npl-2026",
    country: "AU",
    effective: "2026-01-01",
    status: "IN_EFFECT",
    audience: ["STUDY"],
    title: "295,000 new student places prioritised in 2026",
    summary:
      "The 2026 National Planning Level is 295,000 new international students, 25,000 more than 2025. It sets processing priority, not a hard cap.",
    source: src(
      "Increased student intake in 2026 (Study Australia)",
      "https://www.studyaustralia.gov.au/en/tools-and-resources/news/increased-student-intake-for-australia-in-2026",
    ),
  },
  {
    id: "nz-25-hours",
    country: "NZ",
    effective: "2025-11-03",
    status: "IN_EFFECT",
    audience: ["STUDY"],
    title: "Students can work 25 hours a week",
    summary:
      "Eligible student visa holders can work up to 25 hours a week during study, up from 20. New student visas include it; current holders can apply to vary their conditions.",
    source: src(
      "Changes to student visa work rights (Immigration NZ)",
      "https://www.immigration.govt.nz/about-us/news-centre/upcoming-changes-to-student-visa-work-rights",
    ),
  },
] satisfies readonly RuleChange[]);

/** Changes for one country, upcoming first, then newest first. */
export function ruleChangesFor(code: GuideCountry | null): readonly RuleChange[] {
  const rank = (r: RuleChange) => (r.status === "UPCOMING" ? 0 : 1);
  return RULE_CHANGES.filter((r) => r.country === code).sort(
    (a, b) => rank(a) - rank(b) || b.effective.localeCompare(a.effective),
  );
}
