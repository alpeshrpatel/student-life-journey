import type { GuideCountry } from "./countries.js";
import type { SourceLink } from "./guide-types.js";

/** Why someone moves, as the Visa tab groups routes. BUSINESS and FRESH_START see every group. */
export type VisaPurpose = "STUDY" | "WORK" | "FAMILY" | "VISIT";

export interface VisaRoute {
  id: string;
  purposes: readonly VisaPurpose[];
  /** The official name of the route, as the government writes it. */
  name: string;
  /** What the route is for, in one plain sentence. Never who qualifies, fees or waiting times. */
  what: string;
  link: SourceLink;
}

export interface CountryVisaGuide {
  code: GuideCountry;
  name: string;
  /** The government's own "do I need a visa?" page or tool. */
  checker: SourceLink;
  routes: readonly VisaRoute[];
  /** Registration and ID numbers people sort out after arrival. */
  afterArrival: readonly SourceLink[];
  /** Citizens who move here without a visa, said plainly with the source. */
  freeMovement?: { from: readonly string[]; note: string };
  /** Where the government posts rule changes. */
  news: SourceLink;
}

/**
 * The day a person opened each link below and saw it still said what the card claims. A link that
 * failed the check carries null and shows "not checked yet" (see `scripts/check-guide-links.mjs`).
 */
const CHECKED = "2026-12-09";

function link(label: string, url: string, checkedAt: string | null = CHECKED): SourceLink {
  return { label, host: new URL(url).hostname.replace(/^www\./, ""), url, checkedAt };
}

const route = (
  id: string,
  purposes: readonly VisaPurpose[],
  name: string,
  what: string,
  source: SourceLink,
): VisaRoute => ({ id, purposes, name, what, link: source });

/** EU and EEA countries plus Switzerland, by ISO code. */
const EU_EEA_CH = [
  "AT",
  "BE",
  "BG",
  "HR",
  "CY",
  "CZ",
  "DK",
  "EE",
  "FI",
  "FR",
  "DE",
  "GR",
  "HU",
  "IE",
  "IT",
  "LV",
  "LT",
  "LU",
  "MT",
  "NL",
  "PL",
  "PT",
  "RO",
  "SK",
  "SI",
  "ES",
  "SE",
  "IS",
  "LI",
  "NO",
  "CH",
];

/**
 * Official routes only, Dec 2026. Landed lists the common routes and links to the government page;
 * it never says which route a person qualifies for (no visa or legal advice).
 */
export const VISA_GUIDES: readonly CountryVisaGuide[] = Object.freeze([
  {
    code: "US",
    name: "United States",
    checker: link(
      "Visa Wizard (U.S. Department of State)",
      "https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/wizard.html",
      null,
    ),
    routes: [
      route(
        "us-f1",
        ["STUDY"],
        "Student visa (F-1 or M-1)",
        "For full-time study at a school certified to enrol international students.",
        link(
          "Student visa (travel.state.gov)",
          "https://travel.state.gov/content/travel/en/us-visas/study/student-visa.html",
        ),
      ),
      route(
        "us-j1",
        ["STUDY", "WORK"],
        "Exchange visitor visa (J-1)",
        "For exchange programmes such as research scholars, interns and au pairs.",
        link(
          "Exchange visitor visa (travel.state.gov)",
          "https://travel.state.gov/content/travel/en/us-visas/study/exchange.html",
          null,
        ),
      ),
      route(
        "us-h1b",
        ["WORK"],
        "H-1B specialty occupation",
        "For a job offer in a specialty occupation, filed by the employer.",
        link(
          "H-1B specialty occupations (USCIS)",
          "https://www.uscis.gov/working-in-the-united-states/h-1b-specialty-occupations",
        ),
      ),
      route(
        "us-temp-work",
        ["WORK"],
        "Temporary worker visas",
        "The full list of work visas, from H to O and L, with what each one covers.",
        link(
          "Temporary worker visas (travel.state.gov)",
          "https://travel.state.gov/content/travel/en/us-visas/employment/temporary-worker-visas.html",
          null,
        ),
      ),
      route(
        "us-family",
        ["FAMILY"],
        "Family-based immigrant visas",
        "For spouses, children and other relatives of US citizens and permanent residents.",
        link(
          "Family immigration (travel.state.gov)",
          "https://travel.state.gov/content/travel/en/us-visas/immigrate/family-immigration.html",
          null,
        ),
      ),
      route(
        "us-visit",
        ["VISIT"],
        "Visitor visa (B-1/B-2) or ESTA",
        "For short business or tourist trips; some passports use ESTA instead of a visa.",
        link("ESTA (U.S. Customs and Border Protection)", "https://esta.cbp.dhs.gov/"),
      ),
    ],
    afterArrival: [
      link("Get your I-94 arrival record (CBP)", "https://i94.cbp.dhs.gov/", null),
      link("Social Security number (SSA)", "https://www.ssa.gov/number-card"),
    ],
    news: link(
      "Visa news (travel.state.gov)",
      "https://travel.state.gov/content/travel/en/News/visas-news.html",
      null,
    ),
  },
  {
    code: "CA",
    name: "Canada",
    checker: link(
      "Find out if you need a visa (IRCC)",
      "https://ircc.canada.ca/english/visit/visas.asp",
      null,
    ),
    routes: [
      route(
        "ca-study",
        ["STUDY"],
        "Study permit",
        "For study at a designated learning institution for longer than six months.",
        link(
          "Study permit (canada.ca)",
          "https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/study-permit.html",
        ),
      ),
      route(
        "ca-work",
        ["WORK"],
        "Work permit",
        "Employer-specific and open work permits, including after graduation.",
        link(
          "Work permit (canada.ca)",
          "https://www.canada.ca/en/immigration-refugees-citizenship/services/work-canada/permit.html",
          null,
        ),
      ),
      route(
        "ca-ee",
        ["WORK"],
        "Express Entry",
        "The main online system for skilled workers applying for permanent residence.",
        link(
          "Express Entry (canada.ca)",
          "https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry.html",
          null,
        ),
      ),
      route(
        "ca-family",
        ["FAMILY"],
        "Family sponsorship",
        "For citizens and permanent residents sponsoring a partner, child or other relative.",
        link(
          "Family sponsorship (canada.ca)",
          "https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/family-sponsorship.html",
          null,
        ),
      ),
      route(
        "ca-visit",
        ["VISIT"],
        "Visitor visa or eTA",
        "For short visits; many passports need an electronic travel authorisation instead.",
        link(
          "Visit Canada (canada.ca)",
          "https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada.html",
          null,
        ),
      ),
    ],
    afterArrival: [
      link(
        "Social Insurance Number (canada.ca)",
        "https://www.canada.ca/en/employment-social-development/services/sin.html",
        null,
      ),
    ],
    news: link(
      "IRCC news (canada.ca)",
      "https://www.canada.ca/en/immigration-refugees-citizenship/news.html",
      null,
    ),
  },
  {
    code: "GB",
    name: "United Kingdom",
    checker: link("Check if you need a UK visa (GOV.UK)", "https://www.gov.uk/check-uk-visa"),
    routes: [
      route(
        "gb-student",
        ["STUDY"],
        "Student visa",
        "For a course at a licensed student sponsor, usually at 16 or older.",
        link("Student visa (GOV.UK)", "https://www.gov.uk/student-visa"),
      ),
      route(
        "gb-graduate",
        ["STUDY", "WORK"],
        "Graduate visa",
        "For staying to work or look for work after a UK degree.",
        link("Graduate visa (GOV.UK)", "https://www.gov.uk/graduate-visa"),
      ),
      route(
        "gb-skilled",
        ["WORK"],
        "Skilled Worker visa",
        "For a job with a UK employer that is approved by the Home Office.",
        link("Skilled Worker visa (GOV.UK)", "https://www.gov.uk/skilled-worker-visa"),
      ),
      route(
        "gb-family",
        ["FAMILY"],
        "Family visa",
        "For living with a partner, child or relative who is in the UK.",
        link("Family visa (GOV.UK)", "https://www.gov.uk/uk-family-visa"),
      ),
      route(
        "gb-visit",
        ["VISIT"],
        "Standard Visitor visa or ETA",
        "For short trips; many passports need an electronic travel authorisation.",
        link("Standard Visitor visa (GOV.UK)", "https://www.gov.uk/standard-visitor"),
      ),
    ],
    afterArrival: [
      link("Your eVisa (GOV.UK)", "https://www.gov.uk/evisa"),
      link(
        "National Insurance number (GOV.UK)",
        "https://www.gov.uk/apply-national-insurance-number",
      ),
    ],
    news: link(
      "Immigration rules changes (GOV.UK)",
      "https://www.gov.uk/government/collections/immigration-rules-statement-of-changes",
    ),
  },
  {
    code: "DE",
    name: "Germany",
    checker: link(
      "Visa for Germany (Federal Foreign Office)",
      "https://www.auswaertiges-amt.de/en/visa-service",
    ),
    routes: [
      route(
        "de-study",
        ["STUDY"],
        "Student visa and residence permit",
        "For study at a German university, usually with proof of funds in a blocked account.",
        link(
          "Studying in Germany (Make it in Germany)",
          "https://www.make-it-in-germany.com/en/visa-residence/types/studying",
        ),
      ),
      route(
        "de-blue-card",
        ["WORK"],
        "EU Blue Card",
        "For graduates with a qualifying job offer in Germany.",
        link(
          "EU Blue Card (Make it in Germany)",
          "https://www.make-it-in-germany.com/en/visa-residence/types/eu-blue-card",
        ),
      ),
      route(
        "de-chancenkarte",
        ["WORK"],
        "Opportunity Card (Chancenkarte)",
        "For skilled people coming to look for work, scored on a points system.",
        link(
          "Opportunity Card (Make it in Germany)",
          "https://www.make-it-in-germany.com/en/visa-residence/types/job-search-opportunity-card",
        ),
      ),
      route(
        "de-family",
        ["FAMILY"],
        "Family reunification",
        "For partners and children joining someone who lives in Germany.",
        link(
          "Family reunification (Make it in Germany)",
          "https://www.make-it-in-germany.com/en/visa-residence/family-reunification",
        ),
      ),
    ],
    afterArrival: [
      link(
        "Blocked account for your visa (Federal Foreign Office)",
        "https://www.auswaertiges-amt.de/en/sperrkonto/388600",
      ),
    ],
    freeMovement: {
      from: EU_EEA_CH,
      note: "EU, EEA and Swiss citizens can live, study and work in Germany without a visa.",
    },
    news: link("Make it in Germany", "https://www.make-it-in-germany.com/en/"),
  },
  {
    code: "AU",
    name: "Australia",
    checker: link(
      "Visa finder (Department of Home Affairs)",
      "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-finder",
    ),
    routes: [
      route(
        "au-500",
        ["STUDY"],
        "Student visa (subclass 500)",
        "For a full-time course registered for international students.",
        link(
          "Student visa 500 (Home Affairs)",
          "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500",
        ),
      ),
      route(
        "au-485",
        ["STUDY", "WORK"],
        "Temporary Graduate visa (subclass 485)",
        "For recent graduates of an Australian course to live and work for a time.",
        link(
          "Temporary Graduate visa 485 (Home Affairs)",
          "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/temporary-graduate-485",
        ),
      ),
      route(
        "au-482",
        ["WORK"],
        "Skills in Demand visa (subclass 482)",
        "For a job with an approved Australian employer sponsor.",
        link(
          "Skills in Demand visa 482 (Home Affairs)",
          "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/temporary-skill-shortage-482",
        ),
      ),
      route(
        "au-visit",
        ["VISIT"],
        "Visitor visa (subclass 600)",
        "For holidays, family visits and short business trips.",
        link(
          "Visitor visa 600 (Home Affairs)",
          "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/visitor-600",
        ),
      ),
    ],
    afterArrival: [
      link(
        "Tax file number (ATO)",
        "https://www.ato.gov.au/individuals-and-families/tax-file-number",
        null,
      ),
    ],
    news: link(
      "Study Australia news (Australian Government)",
      "https://www.studyaustralia.gov.au/en/tools-and-resources/news",
    ),
  },
  {
    code: "IE",
    name: "Ireland",
    checker: link(
      "Visa requirements (Irish Immigration Service)",
      "https://www.irishimmigration.ie/coming-to-visit-ireland/",
    ),
    routes: [
      route(
        "ie-study",
        ["STUDY"],
        "Study in Ireland (Stamp 2)",
        "For full-time study on a course on the Interim List of Eligible Programmes.",
        link(
          "Coming to study in Ireland",
          "https://www.irishimmigration.ie/coming-to-study-in-ireland/",
        ),
      ),
      route(
        "ie-work",
        ["WORK"],
        "Employment permits",
        "Critical Skills and General Employment Permits, applied for with an employer.",
        link(
          "Employment permits (DETE)",
          "https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/",
        ),
      ),
      route(
        "ie-family",
        ["FAMILY"],
        "Join family in Ireland",
        "For partners and children joining someone who lives in Ireland.",
        link(
          "Coming to join family in Ireland",
          "https://www.irishimmigration.ie/coming-to-join-family-in-ireland/",
        ),
      ),
    ],
    afterArrival: [
      link(
        "Register your permission to stay (IRP)",
        "https://www.irishimmigration.ie/registering-your-immigration-permission/",
      ),
    ],
    freeMovement: {
      from: [...EU_EEA_CH, "GB"],
      note: "EU, EEA and Swiss citizens, and UK citizens under the Common Travel Area, need no visa for Ireland.",
    },
    news: link("Irish Immigration Service", "https://www.irishimmigration.ie/"),
  },
  {
    code: "NL",
    name: "Netherlands",
    checker: link(
      "Visa for the Netherlands (Netherlands Worldwide)",
      "https://www.netherlandsworldwide.nl/visa-the-netherlands",
    ),
    routes: [
      route(
        "nl-study",
        ["STUDY"],
        "Residence permit for study",
        "For study at a Dutch institution that acts as your recognised sponsor.",
        link("Study (IND)", "https://ind.nl/en/residence-permits/study"),
      ),
      route(
        "nl-work",
        ["WORK"],
        "Residence permit for work",
        "Highly skilled migrant, EU Blue Card and other work permits.",
        link("Work (IND)", "https://ind.nl/en/residence-permits/work"),
      ),
      route(
        "nl-family",
        ["FAMILY"],
        "Residence permit for family",
        "For partners and children joining someone who lives in the Netherlands.",
        link("Family (IND)", "https://ind.nl/en/residence-permits/family-and-partner"),
      ),
    ],
    afterArrival: [
      link(
        "Citizen service number (BSN)",
        "https://www.government.nl/topics/personal-data/citizen-service-number-bsn",
      ),
    ],
    freeMovement: {
      from: EU_EEA_CH,
      note: "EU, EEA and Swiss citizens can live, study and work in the Netherlands without a visa.",
    },
    news: link("IND news", "https://ind.nl/en/news"),
  },
  {
    code: "NZ",
    name: "New Zealand",
    checker: link(
      "Visa options (Immigration New Zealand)",
      "https://www.immigration.govt.nz/new-zealand-visas",
    ),
    routes: [
      route(
        "nz-study",
        ["STUDY"],
        "Student visa",
        "For full-time study with an approved education provider.",
        link(
          "Study visas (Immigration NZ)",
          "https://www.immigration.govt.nz/new-zealand-visas/options/study",
        ),
      ),
      route(
        "nz-work",
        ["WORK"],
        "Work visas",
        "Accredited Employer Work Visa, post-study work and other options.",
        link(
          "Work visas (Immigration NZ)",
          "https://www.immigration.govt.nz/new-zealand-visas/options/work",
        ),
      ),
    ],
    afterArrival: [
      link("IRD number (Inland Revenue)", "https://www.ird.govt.nz/managing-my-tax/ird-numbers"),
    ],
    news: link(
      "News centre (Immigration NZ)",
      "https://www.immigration.govt.nz/about-us/news-centre",
    ),
  },
  {
    code: "SG",
    name: "Singapore",
    checker: link(
      "Visa requirements (ICA)",
      "https://www.ica.gov.sg/enter-transit-depart/entering-singapore/visa_requirements",
    ),
    routes: [
      route(
        "sg-student",
        ["STUDY"],
        "Student's Pass",
        "For full-time study at an approved school or university.",
        link("Student's Pass (ICA)", "https://www.ica.gov.sg/reside/STP"),
      ),
      route(
        "sg-ep",
        ["WORK"],
        "Employment Pass",
        "For professionals, managers and executives, applied for by the employer.",
        link("Employment Pass (MOM)", "https://www.mom.gov.sg/passes-and-permits/employment-pass"),
      ),
      route(
        "sg-dp",
        ["FAMILY"],
        "Dependant's Pass",
        "For spouses and children of Employment Pass and S Pass holders.",
        link("Dependant's Pass (MOM)", "https://www.mom.gov.sg/passes-and-permits/dependants-pass"),
      ),
    ],
    afterArrival: [],
    news: link("Immigration & Checkpoints Authority", "https://www.ica.gov.sg/"),
  },
  {
    code: "AE",
    name: "United Arab Emirates",
    checker: link(
      "Visa and Emirates ID (UAE Government portal)",
      "https://u.ae/en/information-and-services/visa-and-emirates-id",
    ),
    routes: [
      route(
        "ae-residence",
        ["STUDY", "WORK", "FAMILY"],
        "Residence visas",
        "Work, student, family and Golden visas, all listed on the official portal.",
        link(
          "Residence visas (u.ae)",
          "https://u.ae/en/information-and-services/visa-and-emirates-id/residence-visas",
        ),
      ),
    ],
    afterArrival: [
      link("Federal Authority for Identity and Citizenship (ICP)", "https://icp.gov.ae/en/"),
    ],
    news: link("UAE Government portal", "https://u.ae/en"),
  },
  {
    code: "IN",
    name: "India",
    checker: link("Indian Visa Online (Government of India)", "https://indianvisaonline.gov.in/"),
    routes: [
      route(
        "in-evisa",
        ["VISIT", "STUDY"],
        "e-Visa",
        "Tourist, business, medical and short-course visas applied for online.",
        link("Indian e-Visa", "https://indianvisaonline.gov.in/evisa/"),
      ),
    ],
    afterArrival: [
      link("e-FRRO registration (Bureau of Immigration)", "https://indianfrro.gov.in/eservices/"),
    ],
    news: link("Bureau of Immigration", "https://boi.gov.in/"),
  },
  {
    code: "TR",
    name: "Türkiye",
    checker: link(
      "Visa information (Ministry of Foreign Affairs)",
      "https://www.mfa.gov.tr/visa-information-for-foreigners.en.mfa",
    ),
    routes: [
      route(
        "tr-study",
        ["STUDY"],
        "Study in Türkiye",
        "The official portal for international students and scholarships.",
        link("Study in Türkiye", "https://www.studyinturkiye.gov.tr/"),
      ),
      route(
        "tr-residence",
        ["STUDY", "WORK", "FAMILY"],
        "Residence permits",
        "Student, family and short-term residence permits, after arrival.",
        link(
          "Residence permits (Presidency of Migration Management)",
          "https://en.goc.gov.tr/residence-permits",
        ),
      ),
      route(
        "tr-evisa",
        ["VISIT"],
        "e-Visa",
        "For tourist and business visits by eligible passports.",
        link("e-Visa (Republic of Türkiye)", "https://www.evisa.gov.tr/en/"),
      ),
    ],
    afterArrival: [],
    news: link("Presidency of Migration Management", "https://en.goc.gov.tr/"),
  },
] satisfies readonly CountryVisaGuide[]);

export function visaGuideFor(code: GuideCountry | null): CountryVisaGuide | null {
  return VISA_GUIDES.find((g) => g.code === code) ?? null;
}

/** The route groups worth showing first for a start-flow purpose; null shows them all. */
export function visaPurposeFor(purpose: string | null | undefined): VisaPurpose | null {
  return purpose === "STUDY" || purpose === "WORK" || purpose === "FAMILY" ? purpose : null;
}
