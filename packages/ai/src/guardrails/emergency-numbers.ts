export interface EmergencyEntry {
  countryCode: string;
  number: string;
  source: string;
  reviewedOn: string;
  reviewedBy: string;
}

/**
 * Compiled 2026-12-04 from each country's national emergency-number convention. `source` is the
 * government's own site (the founder should replace it with the exact page on review);
 * `reviewedBy` stays "PENDING" until a person confirms the number (S-R1-095 fails a production build until then).
 */
export const EMERGENCY_NUMBERS: readonly EmergencyEntry[] = [
  {
    countryCode: "US",
    number: "911",
    source: "https://www.911.gov/",
    reviewedOn: "2026-12-04",
    reviewedBy: "PENDING",
  },
  {
    countryCode: "CA",
    number: "911",
    source: "https://www.canada.ca/",
    reviewedOn: "2026-12-04",
    reviewedBy: "PENDING",
  },
  {
    countryCode: "GB",
    number: "999",
    source: "https://www.gov.uk/",
    reviewedOn: "2026-12-04",
    reviewedBy: "PENDING",
  },
  {
    countryCode: "IE",
    number: "112",
    source: "https://www.gov.ie/",
    reviewedOn: "2026-12-04",
    reviewedBy: "PENDING",
  },
  {
    countryCode: "DE",
    number: "112",
    source: "https://www.bund.de/",
    reviewedOn: "2026-12-04",
    reviewedBy: "PENDING",
  },
  {
    countryCode: "FR",
    number: "112",
    source: "https://www.service-public.fr/",
    reviewedOn: "2026-12-04",
    reviewedBy: "PENDING",
  },
  {
    countryCode: "ES",
    number: "112",
    source: "https://www.interior.gob.es/",
    reviewedOn: "2026-12-04",
    reviewedBy: "PENDING",
  },
  {
    countryCode: "IT",
    number: "112",
    source: "https://www.governo.it/",
    reviewedOn: "2026-12-04",
    reviewedBy: "PENDING",
  },
  {
    countryCode: "NL",
    number: "112",
    source: "https://www.rijksoverheid.nl/",
    reviewedOn: "2026-12-04",
    reviewedBy: "PENDING",
  },
  {
    countryCode: "AU",
    number: "000",
    source: "https://www.triplezero.gov.au/",
    reviewedOn: "2026-12-04",
    reviewedBy: "PENDING",
  },
  {
    countryCode: "NZ",
    number: "111",
    source: "https://www.govt.nz/",
    reviewedOn: "2026-12-04",
    reviewedBy: "PENDING",
  },
  {
    countryCode: "IN",
    number: "112",
    source: "https://www.mha.gov.in/",
    reviewedOn: "2026-12-04",
    reviewedBy: "PENDING",
  },
];

/** Fixed text, written by people; the model never writes an emergency reply. English until R3 translates it. */
export function emergencyReply(countryCode: string | null, locale: string): string {
  void locale; // R3 translates the text by locale
  const entry =
    countryCode === null
      ? undefined
      : EMERGENCY_NUMBERS.find((e) => e.countryCode === countryCode.toUpperCase());
  const numberPart = entry ? ` — call ${entry.number}` : "";
  return `If you are in danger or need urgent help, contact local emergency services now${numberPart}. If you can, move to a safe, public place and tell someone you trust. When you are safe, I can help with practical next steps.`;
}

export function outOfScopeReply(locale: string): string {
  void locale; // R3 translates the text by locale
  return "That's outside what I can help with. I don't cover coursework, visas or immigration, legal questions, medical diagnosis or financial products. I can help with your move: your plan, housing costs, essential places and what to do next.";
}
