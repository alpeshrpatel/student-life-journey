import type { CountryId, GuideLink, Rule } from "./types.js";

/**
 * What is the same in every city of one country: money and units, the emergency number, the
 * labels for its taxes, and the national pages every international arrival needs. A city guide
 * names its country (`CityGuide.country`); the layout reads the rest from here. Links only, to the
 * government page that sets each rule. This file imports nothing at runtime, so Node tests load it.
 */
export interface CountryKit {
  id: CountryId;
  /** Used in headings: "Rules everywhere in the US". */
  name: string;
  /** ISO 4217 code and the locale that formats it, e.g. USD and en-US gives "$1,234". */
  currency: string;
  locale: string;
  /** Metric guides store °C, cm of snow and mm of rain; the US stores °F and inches. */
  metric: boolean;
  emergency: { number: string; body: string };
  taxes: { sales: string; income: string };
  /** One sentence on what the rent survey measures, shown in the Money chapter. */
  rentNote: string;
  essentials: readonly GuideLink[];
  careers: readonly GuideLink[];
  rules: readonly Rule[];
}

const us: CountryKit = {
  id: "us",
  name: "the US",
  currency: "USD",
  locale: "en-US",
  metric: false,
  emergency: { number: "911", body: "Police, fire and ambulance, free from any phone." },
  taxes: { sales: "Sales tax", income: "State income tax" },
  rentNote: "Rents are HUD's Fair Market Rents, a typical rent for a modest home, not a quote.",
  essentials: [
    {
      label: "Study in the States (DHS)",
      url: "https://studyinthestates.dhs.gov",
      note: "Official US government site for international students.",
    },
    {
      label: "Social Security number and card (SSA)",
      url: "https://www.ssa.gov/number-card",
      note: "Official page on getting a number or card.",
    },
    {
      label: "I-94 arrival record (CBP)",
      url: "https://i94.cbp.dhs.gov",
      note: "Official page to look up or print your arrival record.",
    },
  ],
  careers: [
    {
      label: "Working in the US as a student (DHS)",
      url: "https://studyinthestates.dhs.gov/students/work/working-in-the-united-states",
      note: "Official guide to on-campus work, CPT and OPT. Your school's DSO signs off first.",
    },
    {
      label: "H-1B Employer Data Hub (USCIS)",
      url: "https://www.uscis.gov/tools/reports-and-studies/h-1b-employer-data-hub",
      note: "Search which employers in this city have filed H-1B petitions, and how many.",
    },
  ],
  rules: [
    {
      title: "Drinking age is 21",
      body: "Bars and shops check ID. Carry your passport or a state ID; a foreign licence may be refused.",
      url: "https://www.cdc.gov/alcohol/underage-drinking/minimum-legal-drinking-age.html",
    },
    {
      title: "Keep your immigration record clean",
      body: "Keep your address current with your school within 10 days of moving, and never work off campus without written approval.",
      url: "https://studyinthestates.dhs.gov/2014/02/changes-students-must-report-their-dsos",
    },
  ],
};

const ca: CountryKit = {
  id: "ca",
  name: "Canada",
  currency: "CAD",
  locale: "en-CA",
  metric: true,
  emergency: { number: "911", body: "Police, fire and ambulance, free from any phone." },
  taxes: { sales: "HST (added at the till)", income: "Income tax" },
  rentNote:
    "Rents are from CMHC's October survey of purpose-built rentals: the average for units that were vacant, which is closer to what a new tenant pays.",
  essentials: [
    {
      label: "Study in Canada (IRCC)",
      url: "https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada.html",
      note: "Official pages on study permits, extending them and what they allow.",
    },
    {
      label: "Social Insurance Number (Service Canada)",
      url: "https://www.canada.ca/en/employment-social-development/services/sin.html",
      note: "You need a SIN before you start any job.",
    },
    {
      label: "Opening a bank account (FCAC)",
      url: "https://www.canada.ca/en/financial-consumer-agency/services/banking/opening-bank-account.html",
      note: "What ID a bank can ask for, and your rights when you open an account.",
    },
  ],
  careers: [
    {
      label: "Working off campus as a student (IRCC)",
      url: "https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/work/work-off-campus.html",
      note: "Who can work off campus, and the weekly hour limit during classes.",
    },
    {
      label: "Work after you graduate (IRCC)",
      url: "https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/work/after-graduation.html",
      note: "The post-graduation work permit: who qualifies and when to apply.",
    },
    {
      label: "Job Bank (Government of Canada)",
      url: "https://www.jobbank.gc.ca",
      note: "The national job board, with wages by job and city.",
    },
  ],
  rules: [
    {
      title: "Hours off campus have a limit",
      body: "During classes, a study permit that allows work caps off-campus hours each week. Read the current limit before you take a second job.",
      url: "https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/work/work-off-campus.html",
    },
    {
      title: "File a tax return, even with a small income",
      body: "Students who file can get GST/HST credit payments and refunds of tax taken from their pay.",
      url: "https://www.canada.ca/en/revenue-agency/services/tax/international-non-residents/individuals-leaving-entering-canada-non-residents/international-students-studying-canada.html",
    },
  ],
};

const uk: CountryKit = {
  id: "uk",
  name: "the UK",
  currency: "GBP",
  locale: "en-GB",
  metric: true,
  emergency: {
    number: "999",
    body: "Police, fire and ambulance, free from any phone. 112 works too. For urgent health questions, call 111.",
  },
  taxes: { sales: "VAT (already in prices)", income: "Income tax" },
  rentNote:
    "Rents are ONS averages across all private tenancies, old and new, so a new let usually costs more.",
  essentials: [
    {
      label: "Student visa (GOV.UK)",
      url: "https://www.gov.uk/student-visa",
      note: "Official rules for the Student visa: money, documents, work and extending.",
    },
    {
      label: "Your eVisa and UKVI account",
      url: "https://www.gov.uk/get-access-evisa",
      note: "Your immigration status is online. You share it to prove your right to work or rent.",
    },
    {
      label: "National Insurance number",
      url: "https://www.gov.uk/apply-national-insurance-number",
      note: "Apply once you can work in the UK. You can start a job while you wait.",
    },
    {
      label: "Register with a GP (NHS)",
      url: "https://www.nhs.uk/nhs-services/gps/how-to-register-with-a-gp-surgery/",
      note: "Sign up with a local doctor in your first weeks, before you are ill.",
    },
  ],
  careers: [
    {
      label: "Working during your studies (UKCISA)",
      url: "https://www.ukcisa.org.uk/student-advice/working/",
      note: "The UK Council for International Student Affairs on hours, term dates and job types.",
    },
    {
      label: "Graduate visa (GOV.UK)",
      url: "https://www.gov.uk/graduate-visa",
      note: "Stay and work after your degree: who qualifies and how long it lasts.",
    },
    {
      label: "Find a job (DWP)",
      url: "https://www.gov.uk/find-a-job",
      note: "The government's job search.",
    },
  ],
  rules: [
    {
      title: "Landlords must check your right to rent",
      body: "In England, a landlord or agent checks your immigration status before you move in. You share it with a code from your UKVI account.",
      url: "https://www.gov.uk/prove-right-to-rent",
    },
    {
      title: "Live TV needs a TV licence",
      body: "Watching live TV on any device, or anything on BBC iPlayer, needs a licence. Netflix and YouTube alone do not.",
      url: "https://www.gov.uk/tv-licence",
    },
    {
      title: "Drinking age is 18",
      body: "Shops and bars ask anyone who looks under 25 for ID. Carry your passport or a proof-of-age card.",
      url: "https://www.gov.uk/alcohol-young-people-law",
    },
  ],
};

const au: CountryKit = {
  id: "au",
  name: "Australia",
  currency: "AUD",
  locale: "en-AU",
  metric: true,
  emergency: {
    number: "000",
    body: "Police, fire and ambulance, free from any phone. 112 also works from a mobile.",
  },
  taxes: { sales: "GST (already in prices)", income: "Income tax" },
  rentNote:
    "Rents are state medians for new bonds lodged, quoted per week as Australians do. Multiply by about 4.3 for a month.",
  essentials: [
    {
      label: "Student visa, subclass 500 (Home Affairs)",
      url: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500",
      note: "Official visa page: conditions, work limits and changing courses.",
    },
    {
      label: "Check your visa conditions (VEVO)",
      url: "https://immi.homeaffairs.gov.au/visas/already-have-a-visa/check-visa-details-and-conditions/check-conditions-online",
      note: "Look up your visa online. Employers and landlords may ask you to.",
    },
    {
      label: "Tax file number (ATO)",
      url: "https://www.ato.gov.au/individuals-and-families/tax-file-number/apply-for-a-tfn",
      note: "Apply online once you arrive, before your first pay day.",
    },
    {
      label: "Overseas Student Health Cover",
      url: "https://www.privatehealth.gov.au/health_insurance/overseas/overseas_student_health_cover.htm",
      note: "Health cover is a visa condition for your whole stay.",
    },
  ],
  careers: [
    {
      label: "Workplace rights for visa holders (Fair Work)",
      url: "https://www.fairwork.gov.au/find-help-for/visa-holders-and-migrants",
      note: "You get the same minimum pay and rights as anyone else, whatever your visa.",
    },
    {
      label: "Temporary Graduate visa, subclass 485",
      url: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/temporary-graduate-485",
      note: "Stay and work after your degree: who qualifies and for how long.",
    },
    {
      label: "Workforce Australia jobs",
      url: "https://www.workforceaustralia.gov.au",
      note: "The government's job board.",
    },
  ],
  rules: [
    {
      title: "Work hours are capped during term",
      body: "Student visa holders can work a set number of hours a fortnight while their course is in session, and more in scheduled breaks.",
      url: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500",
    },
    {
      title: "Keep health cover for your whole stay",
      body: "Overseas Student Health Cover must not lapse while you hold a student visa.",
      url: "https://www.privatehealth.gov.au/health_insurance/overseas/overseas_student_health_cover.htm",
    },
  ],
};

export const countries: Readonly<Record<CountryId, CountryKit>> = { us, ca, uk, au };

/** "$2,518", "£1,774"; `cents` keeps two decimals, for wages. */
export const money = (kit: CountryKit, amount: number, cents = false): string =>
  new Intl.NumberFormat(kit.locale, {
    style: "currency",
    currency: kit.currency,
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  }).format(amount);

/** A temperature in °F, whatever the country stores, for rules that read the weather. */
export const toF = (kit: CountryKit, t: number): number => (kit.metric ? (t * 9) / 5 + 32 : t);
