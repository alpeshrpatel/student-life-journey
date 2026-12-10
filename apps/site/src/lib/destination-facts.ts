/**
 * The numbers on a country page and where each one comes from. The values are fetched, not typed:
 * `scripts/fetch-destination-facts.mjs` writes `content/destination-facts.json` from the World Bank,
 * UNESCO and ISO 4217. Every fact carries the year it describes and a link to its publisher.
 */
import facts from "../content/destination-facts.json";

export interface Fact {
  value: number;
  year: number;
}

export interface CountryFacts {
  iso3: string;
  capital?: string;
  currency?: { code: string; name: string };
  population?: Fact;
  bornAbroad?: Fact;
  unemployment?: Fact;
  youthUnemployment?: Fact;
  gdpPerPerson?: Fact;
  /** Household prices compared with the US, where the US is 1. */
  prices?: Fact;
  students?: Fact;
  studentShare?: Fact;
  studentsFromIndia?: Fact;
}

export const factsFetched: string = facts.fetched;

export const factsFor = (code: string): CountryFacts | undefined =>
  (facts.countries as Record<string, CountryFacts>)[code];

export interface Source {
  name: string;
  url: string;
}

const worldBank = (indicator: string, code: string, name: string): Source => ({
  name,
  url: `https://data.worldbank.org/indicator/${indicator}?locations=${code.toUpperCase()}`,
});

/** Where each fact is published. The World Bank pages are its own data site; the others are the agencies' homes. */
export const sources = {
  capital: { name: "World Bank Open Data", url: "https://data.worldbank.org/" },
  population: (code: string) => worldBank("SP.POP.TOTL", code, "World Bank"),
  bornAbroad: (code: string) => worldBank("SM.POP.TOTL.ZS", code, "UN DESA via World Bank"),
  unemployment: (code: string) => worldBank("SL.UEM.TOTL.ZS", code, "ILO via World Bank"),
  youthUnemployment: (code: string) => worldBank("SL.UEM.1524.ZS", code, "ILO via World Bank"),
  gdpPerPerson: (code: string) => worldBank("NY.GDP.PCAP.PP.CD", code, "World Bank"),
  /** Two series: the PPP rate for household spending and the market exchange rate. */
  prices: (code: string): Source[] => [
    worldBank("PA.NUS.PRVT.PP", code, "World Bank (PPP rate)"),
    worldBank("PA.NUS.FCRF", code, "World Bank (exchange rate)"),
  ],
  students: { name: "UNESCO Institute for Statistics", url: "https://databrowser.uis.unesco.org/" },
  currency: {
    name: "ISO 4217 (SIX Group, maintenance agency)",
    url: "https://www.six-group.com/en/products-services/financial-information/market-reference-data/data-standards.html",
  },
} as const;

const en = "en-US";

/** 41,651,653 becomes "41.7 million"; smaller numbers keep their digits. */
export function compact(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2).replace(/\.?0+$/, "")} billion`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, "")} million`;
  return Math.round(n).toLocaleString(en);
}

/** The same number as `compact`, in two pieces so the digits can roll: ["41.7", "million"]. */
export function compactParts(n: number): [number: string, unit: string] {
  const text = compact(n);
  const at = text.search(/ (million|billion)$/);
  return at < 0 ? [text, ""] : [text.slice(0, at), text.slice(at + 1)];
}

export const whole = (n: number): string => Math.round(n).toLocaleString(en);
export const percent = (n: number): string =>
  `${n < 10 ? n.toFixed(1).replace(/\.0$/, "") : Math.round(n)}%`;
/** 0.81 becomes "81": prices with the US at 100. */
export const priceIndex = (ratio: number): number => Math.round(ratio * 100);
export const dollars = (n: number): string => `$${whole(n)}`;
