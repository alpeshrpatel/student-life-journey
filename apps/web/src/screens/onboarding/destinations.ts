/**
 * Countries offered as photo tiles in the start flow, with their popular cities.
 * Photos: Unsplash (Unsplash License), self-hosted in `public/destinations` because the
 * Content-Security-Policy allows images from this origin only. Sources: `docs/design/start-flow/CREDITS.md`.
 * Airport codes are only the label on the "Your move" pass, never a booking or route claim.
 */
export interface City {
  name: string;
  /** State, province or region shown next to the name (empty when the country has none). */
  region: string;
  /** Main airport, shown on the pass. */
  iata: string;
}

export interface Destination {
  /** ISO 3166-1 alpha-2. */
  code: "IN" | "AE" | "SG" | "TR" | "US" | "CA" | "AU" | "GB" | "DE" | "IE" | "NZ" | "NL";
  name: string;
  /** ISO 4217, used for the plan's money. */
  currency: string;
  /** Airport shown when only the country is known. */
  hub: string;
  cities: readonly City[];
}

const c = (name: string, region: string, iata: string): City => ({ name, region, iata });

export const DESTINATIONS: readonly Destination[] = [
  {
    code: "IN",
    name: "India",
    currency: "INR",
    hub: "DEL",
    cities: [
      c("Delhi", "DL", "DEL"),
      c("Mumbai", "MH", "BOM"),
      c("Bengaluru", "KA", "BLR"),
      c("Hyderabad", "TG", "HYD"),
      c("Chennai", "TN", "MAA"),
      c("Pune", "MH", "PNQ"),
      c("Kolkata", "WB", "CCU"),
      c("Ahmedabad", "GJ", "AMD"),
    ],
  },
  {
    code: "AE",
    name: "United Arab Emirates",
    currency: "AED",
    hub: "DXB",
    cities: [c("Dubai", "", "DXB"), c("Abu Dhabi", "", "AUH"), c("Sharjah", "", "SHJ")],
  },
  {
    code: "SG",
    name: "Singapore",
    currency: "SGD",
    hub: "SIN",
    cities: [c("Singapore", "", "SIN")],
  },
  {
    code: "TR",
    name: "Turkey",
    currency: "TRY",
    hub: "IST",
    cities: [
      c("Istanbul", "", "IST"),
      c("Ankara", "", "ESB"),
      c("Izmir", "", "ADB"),
      c("Antalya", "", "AYT"),
    ],
  },
  {
    code: "US",
    name: "United States",
    currency: "USD",
    hub: "JFK",
    cities: [
      c("New York", "NY", "JFK"),
      c("Los Angeles", "CA", "LAX"),
      c("San Francisco", "CA", "SFO"),
      c("Seattle", "WA", "SEA"),
      c("Boston", "MA", "BOS"),
      c("Chicago", "IL", "ORD"),
      c("Austin", "TX", "AUS"),
      c("Dallas", "TX", "DFW"),
      c("Houston", "TX", "IAH"),
      c("Phoenix", "AZ", "PHX"),
      c("Atlanta", "GA", "ATL"),
      c("Washington", "DC", "IAD"),
    ],
  },
  {
    code: "CA",
    name: "Canada",
    currency: "CAD",
    hub: "YYZ",
    cities: [
      c("Toronto", "ON", "YYZ"),
      c("Vancouver", "BC", "YVR"),
      c("Montreal", "QC", "YUL"),
      c("Calgary", "AB", "YYC"),
      c("Ottawa", "ON", "YOW"),
      c("Edmonton", "AB", "YEG"),
      c("Halifax", "NS", "YHZ"),
    ],
  },
  {
    code: "AU",
    name: "Australia",
    currency: "AUD",
    hub: "SYD",
    cities: [
      c("Sydney", "NSW", "SYD"),
      c("Melbourne", "VIC", "MEL"),
      c("Brisbane", "QLD", "BNE"),
      c("Perth", "WA", "PER"),
      c("Adelaide", "SA", "ADL"),
      c("Canberra", "ACT", "CBR"),
    ],
  },
  {
    code: "GB",
    name: "United Kingdom",
    currency: "GBP",
    hub: "LHR",
    cities: [
      c("London", "England", "LHR"),
      c("Manchester", "England", "MAN"),
      c("Birmingham", "England", "BHX"),
      c("Edinburgh", "Scotland", "EDI"),
      c("Glasgow", "Scotland", "GLA"),
      c("Bristol", "England", "BRS"),
      c("Leeds", "England", "LBA"),
    ],
  },
  {
    code: "DE",
    name: "Germany",
    currency: "EUR",
    hub: "FRA",
    cities: [
      c("Berlin", "", "BER"),
      c("Munich", "", "MUC"),
      c("Frankfurt", "", "FRA"),
      c("Hamburg", "", "HAM"),
      c("Cologne", "", "CGN"),
      c("Stuttgart", "", "STR"),
    ],
  },
  {
    code: "IE",
    name: "Ireland",
    currency: "EUR",
    hub: "DUB",
    cities: [c("Dublin", "", "DUB"), c("Cork", "", "ORK"), c("Limerick", "", "SNN")],
  },
  {
    code: "NZ",
    name: "New Zealand",
    currency: "NZD",
    hub: "AKL",
    cities: [c("Auckland", "", "AKL"), c("Wellington", "", "WLG"), c("Christchurch", "", "CHC")],
  },
  {
    code: "NL",
    name: "Netherlands",
    currency: "EUR",
    hub: "AMS",
    cities: [
      c("Amsterdam", "", "AMS"),
      c("Rotterdam", "", "RTM"),
      c("Eindhoven", "", "EIN"),
      c("Utrecht", "", "AMS"),
    ],
  },
];

export type CountryCode = Destination["code"];

export function destinationByCode(code: string | null | undefined): Destination | undefined {
  return DESTINATIONS.find((d) => d.code === code);
}

/** Tile photo, in two widths for `srcset`. */
export function photoSrc(code: CountryCode, width: 640 | 1280): string {
  return `/destinations/${code.toLowerCase()}-${String(width)}.webp`;
}

/** "Delhi, Mumbai +6": the first two cities and how many more there are. */
export function citySummary(d: Destination): string {
  const [first, second] = d.cities;
  if (first === undefined) return "";
  if (second === undefined) return first.name;
  const more = d.cities.length - 2;
  return `${first.name}, ${second.name}${more > 0 ? ` +${String(more)}` : ""}`;
}

/** Countries whose name or cities contain the query (case and accents ignored). */
export function searchDestinations(query: string): Destination[] {
  const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const q = fold(query.trim());
  if (q === "") return [...DESTINATIONS];
  return DESTINATIONS.filter(
    (d) => fold(d.name).includes(q) || d.cities.some((city) => fold(city.name).includes(q)),
  );
}

/**
 * The text saved as the destination: "Los Angeles, United States", or the country alone while the
 * city is not decided. The country goes last so the official-links card can read it.
 */
export function placeText(country: Destination, city: string | null): string {
  return city === null || city.trim() === "" ? country.name : `${city.trim()}, ${country.name}`;
}
