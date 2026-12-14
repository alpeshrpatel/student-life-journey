/**
 * Fetches the numbers on every country page from the organisations that publish them, and writes
 * `src/content/destination-facts.json`. Run by hand, about once a year (the World Bank and UNESCO
 * publish new years in spring and autumn): `node --experimental-strip-types scripts/fetch-destination-facts.mjs`.
 *
 * Sources (each fact keeps the year it describes; the page links to the publisher):
 *  - World Bank Open Data API (CC BY 4.0): capital, population, born abroad, unemployment, income
 *    per person, and the two series behind "prices compared with the US".
 *  - UNESCO Institute for Statistics API: international students, their share of all students and
 *    how many come from India.
 *  - ISO 4217 list from SIX Group, the maintenance agency: the official name of each currency.
 * Nothing is typed in by hand: a fact a source does not have is simply left out of the file.
 */
import { writeFileSync } from "node:fs";
import { allCountries } from "../src/content/destinations.ts";

const OUT = new URL("../src/content/destination-facts.json", import.meta.url);
const AGENT = "slj-data-fetch/1.0";
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function getJson(url) {
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "user-agent": AGENT },
        signal: AbortSignal.timeout(90_000),
      });
      if (res.status === 429 || res.status >= 500) {
        await pause(3000 * (attempt + 1));
        continue;
      }
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      return await res.json();
    } catch (error) {
      if (attempt === 5) throw error;
      await pause(3000 * (attempt + 1));
    }
  }
  throw new Error(`gave up on ${url}`);
}

// ---- World Bank -------------------------------------------------------------------------------
const wb = (path) =>
  `https://api.worldbank.org/v2/${path}${path.includes("?") ? "&" : "?"}format=json&per_page=20000`;
const meta = new Map();
for (const row of (await getJson(wb("country")))[1]) meta.set(row.iso2Code.toLowerCase(), row);

/** Latest non-empty value of an indicator for every economy: Map<iso3, {value, year}>. */
async function latest(indicator) {
  const rows = (await getJson(wb(`country/all/indicator/${indicator}?mrnev=1`)))[1] ?? [];
  return new Map(
    rows
      .filter((r) => r.value !== null && r.countryiso3code)
      .map((r) => [r.countryiso3code, { value: r.value, year: Number(r.date) }]),
  );
}
/** Every year of an indicator, for pairing two series: Map<iso3, Map<year, value>>. */
async function series(indicator) {
  const rows = (await getJson(wb(`country/all/indicator/${indicator}?date=2015:2026`)))[1] ?? [];
  const by = new Map();
  for (const r of rows) {
    if (r.value === null || !r.countryiso3code) continue;
    if (!by.has(r.countryiso3code)) by.set(r.countryiso3code, new Map());
    by.get(r.countryiso3code).set(Number(r.date), r.value);
  }
  return by;
}

const population = await latest("SP.POP.TOTL");
const bornAbroad = await latest("SM.POP.TOTL.ZS");
const unemployment = await latest("SL.UEM.TOTL.ZS");
const youthUnemployment = await latest("SL.UEM.1524.ZS");
const gdpPerPerson = await latest("NY.GDP.PCAP.PP.CD");
const ppp = await series("PA.NUS.PRVT.PP");
const fx = await series("PA.NUS.FCRF");

/** Household prices compared with the US (US = 1): the PPP rate for private consumption over the market rate. */
function prices(iso3) {
  const a = ppp.get(iso3);
  const b = fx.get(iso3);
  if (!a || !b) return undefined;
  const year = Math.max(...[...a.keys()].filter((y) => b.has(y)));
  return Number.isFinite(year) ? { value: a.get(year) / b.get(year), year } : undefined;
}

// ---- UNESCO Institute for Statistics ---------------------------------------------------------
const uis = await getJson(
  "https://api.uis.unesco.org/api/public/data/indicators?indicator=26637&indicator=26533&indicator=MSEP.5T8&geoUnitType=NATIONAL&start=2018",
);
function uisLatest(indicator, iso3) {
  const rows = uis.records.filter(
    (r) => r.indicatorId === indicator && r.geoUnit === iso3 && r.value !== null,
  );
  rows.sort((a, b) => b.year - a.year);
  return rows[0] ? { value: rows[0].value, year: rows[0].year } : undefined;
}

// ---- ISO 4217 --------------------------------------------------------------------------------
const xml = await (
  await fetch(
    "https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml",
    {
      headers: { "user-agent": AGENT },
    },
  )
).text();
const currencyNames = new Map();
for (const [, entry] of xml.matchAll(/<CcyNtry>([\s\S]*?)<\/CcyNtry>/g)) {
  const code = /<Ccy>([A-Z]{3})<\/Ccy>/.exec(entry)?.[1];
  const name = /<CcyNm[^>]*>([^<]+)<\/CcyNm>/.exec(entry)?.[1];
  if (code && name && !currencyNames.has(code)) currencyNames.set(code, name);
}

// ---- Put it together ---------------------------------------------------------------------------
const countries = {};
const missing = [];
for (const c of allCountries) {
  const m = meta.get(c.code);
  if (!m) {
    missing.push(`${c.id}: not in the World Bank country list`);
    continue;
  }
  const iso3 = m.id;
  const currencyName = currencyNames.get(c.currency);
  if (!currencyName) missing.push(`${c.id}: ${c.currency} is not in ISO 4217`);
  const fact = {
    iso3,
    capital: m.capitalCity || undefined,
    currency: currencyName ? { code: c.currency, name: currencyName } : undefined,
    population: population.get(iso3),
    bornAbroad: bornAbroad.get(iso3),
    unemployment: unemployment.get(iso3),
    youthUnemployment: youthUnemployment.get(iso3),
    gdpPerPerson: gdpPerPerson.get(iso3),
    prices: prices(iso3),
    students: uisLatest("26637", iso3),
    studentShare: uisLatest("MSEP.5T8", iso3),
    studentsFromIndia: uisLatest("26533", iso3),
  };
  // A zero from UNESCO means "not reported" far more often than "none": leave it out.
  if (fact.studentsFromIndia && fact.studentsFromIndia.value <= 0) delete fact.studentsFromIndia;
  if (fact.students && fact.students.value <= 0) delete fact.students;
  for (const key of Object.keys(fact)) if (fact[key] === undefined) delete fact[key];
  countries[c.code] = fact;
  const lacks = [
    "capital",
    "population",
    "bornAbroad",
    "unemployment",
    "gdpPerPerson",
    "prices",
    "students",
  ].filter((k) => !(k in fact));
  if (lacks.length) missing.push(`${c.id}: no ${lacks.join(", ")}`);
}

writeFileSync(
  OUT,
  `${JSON.stringify({ fetched: new Date().toISOString().slice(0, 10), countries }, null, 2)}\n`,
);
console.log(`${Object.keys(countries).length} countries written`);
console.log(missing.join("\n"));
