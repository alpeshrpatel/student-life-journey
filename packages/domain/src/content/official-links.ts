import type { IsoDate } from "../relocation/types.js";
import { daysBetween } from "../time/dates.js";

/** One official source. `checkedAt` is null until a person has opened the link and confirmed it. */
export interface OfficialLink {
  /** Locale key suffix under `officialLinks.link.<key>` in the web app. */
  key: "study" | "tax" | "work" | "scholarships";
  label: string;
  /** Host shown on the chip, e.g. "gov.uk". */
  host: string;
  url: string;
  checkedAt: IsoDate | null;
}

export interface CountryLinks {
  code: "US" | "CA" | "GB" | "DE" | "AU";
  name: string;
  /** Local emergency number. Looked up from the national emergency-number list; check before shipping. */
  emergency: string;
  /** Lower-case words that mean this country in a destination such as "Phoenix, AZ" or "Berlin". */
  aliases: readonly string[];
  links: readonly OfficialLink[];
}

/**
 * Links only: no fees, no waiting times, no eligibility rules (Landed gives no visa or legal advice).
 * `checkedAt` is set only for links opened on that date; the rest show "not checked yet".
 */
export const COUNTRY_LINKS: readonly CountryLinks[] = Object.freeze([
  {
    code: "US",
    name: "United States",
    emergency: "911",
    aliases: [
      "united states",
      "usa",
      "u.s.",
      "us",
      "phoenix",
      "new york",
      "boston",
      "chicago",
      "seattle",
      "austin",
      "san francisco",
      "los angeles",
    ],
    links: [
      {
        key: "study",
        label: "Study in the States (DHS)",
        host: "studyinthestates.dhs.gov",
        url: "https://studyinthestates.dhs.gov/",
        checkedAt: null,
      },
      {
        key: "tax",
        label: "Social Security number (SSA)",
        host: "ssa.gov",
        url: "https://www.ssa.gov/ssnumber/",
        checkedAt: null,
      },
    ],
  },
  {
    code: "CA",
    name: "Canada",
    emergency: "911",
    aliases: ["canada", "toronto", "vancouver", "montreal", "ottawa", "calgary", "waterloo"],
    links: [
      {
        key: "study",
        label: "Study in Canada (IRCC)",
        host: "canada.ca",
        url: "https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada.html",
        checkedAt: null,
      },
      {
        key: "tax",
        label: "Social Insurance Number",
        host: "canada.ca",
        url: "https://www.canada.ca/en/employment-social-development/services/sin.html",
        checkedAt: null,
      },
    ],
  },
  {
    code: "GB",
    name: "United Kingdom",
    emergency: "999",
    aliases: [
      "united kingdom",
      "uk",
      "england",
      "scotland",
      "wales",
      "london",
      "manchester",
      "edinburgh",
      "glasgow",
      "birmingham",
    ],
    links: [
      {
        key: "study",
        label: "Student visa (GOV.UK)",
        host: "gov.uk",
        url: "https://www.gov.uk/student-visa",
        checkedAt: "2026-12-05",
      },
      {
        key: "tax",
        label: "National Insurance number (GOV.UK)",
        host: "gov.uk",
        url: "https://www.gov.uk/national-insurance",
        checkedAt: "2026-12-05",
      },
    ],
  },
  {
    code: "DE",
    name: "Germany",
    emergency: "112",
    aliases: [
      "germany",
      "deutschland",
      "berlin",
      "munich",
      "münchen",
      "hamburg",
      "frankfurt",
      "cologne",
      "köln",
    ],
    links: [
      {
        key: "work",
        label: "Make it in Germany (federal portal)",
        host: "make-it-in-germany.com",
        url: "https://www.make-it-in-germany.com/en/",
        checkedAt: "2026-12-05",
      },
      {
        key: "scholarships",
        label: "DAAD: study in Germany",
        host: "daad.de",
        url: "https://www.daad.de/en/",
        checkedAt: "2026-12-05",
      },
    ],
  },
  {
    code: "AU",
    name: "Australia",
    emergency: "000",
    aliases: ["australia", "sydney", "melbourne", "brisbane", "perth", "adelaide", "canberra"],
    links: [
      {
        key: "study",
        label: "Student visa (Home Affairs)",
        host: "immi.homeaffairs.gov.au",
        url: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500",
        checkedAt: "2026-12-05",
      },
      {
        key: "tax",
        label: "Tax file number (ATO)",
        host: "ato.gov.au",
        url: "https://www.ato.gov.au/individuals-and-families/tax-file-number",
        checkedAt: null,
      },
    ],
  },
] satisfies readonly CountryLinks[]);

/** The country a destination text points at ("Phoenix, AZ", "berlin, germany"), or null. */
export function countryForDestination(destination: string): CountryLinks | null {
  const words = destination
    .toLowerCase()
    .split(/[,;/]+/)
    .map((part) => part.trim());
  for (const country of COUNTRY_LINKS) {
    if (words.some((word) => country.aliases.includes(word))) return country;
  }
  return null;
}

/** "fresh" up to 180 days, "stale" up to 365, "old" beyond, "unchecked" when never opened. */
export type Freshness = "fresh" | "stale" | "old" | "unchecked";

export function linkFreshness(checkedAt: IsoDate | null, today: IsoDate): Freshness {
  if (checkedAt === null) return "unchecked";
  const age = daysBetween(checkedAt, today);
  return age <= 180 ? "fresh" : age <= 365 ? "stale" : "old";
}
