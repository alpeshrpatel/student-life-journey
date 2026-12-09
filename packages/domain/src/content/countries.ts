import { countryForDestination } from "./official-links.js";

/**
 * Countries Landed can name from the free text of a route ("Toronto, Canada", "India", "Lagos").
 * The first twelve are the start-flow destinations, which have visa, housing and rule content.
 * The rest are common origins, listed only so a move can be told apart as domestic or international.
 */
export const GUIDE_COUNTRIES = [
  "US",
  "CA",
  "GB",
  "DE",
  "AU",
  "IE",
  "NL",
  "NZ",
  "SG",
  "AE",
  "IN",
  "TR",
] as const;
export type GuideCountry = (typeof GUIDE_COUNTRIES)[number];

interface CountryName {
  code: string;
  /** Lower-case names, short forms and big cities that mean this country on their own. */
  aliases: readonly string[];
}

const NAMES: readonly CountryName[] = [
  { code: "US", aliases: ["united states", "united states of america", "usa", "us", "america"] },
  { code: "CA", aliases: ["canada", "toronto", "vancouver", "montreal", "ottawa", "calgary"] },
  {
    code: "GB",
    aliases: ["united kingdom", "uk", "great britain", "britain", "england", "scotland", "wales"],
  },
  { code: "DE", aliases: ["germany", "deutschland", "berlin", "munich", "münchen", "hamburg"] },
  { code: "AU", aliases: ["australia", "sydney", "melbourne", "brisbane", "canberra"] },
  { code: "IE", aliases: ["ireland", "republic of ireland", "dublin", "cork", "galway"] },
  {
    code: "NL",
    aliases: ["netherlands", "the netherlands", "holland", "amsterdam", "rotterdam", "utrecht"],
  },
  { code: "NZ", aliases: ["new zealand", "aotearoa", "auckland", "wellington", "christchurch"] },
  { code: "SG", aliases: ["singapore"] },
  {
    code: "AE",
    aliases: ["united arab emirates", "uae", "dubai", "abu dhabi", "sharjah"],
  },
  {
    code: "IN",
    aliases: [
      "india",
      "bharat",
      "delhi",
      "new delhi",
      "mumbai",
      "bengaluru",
      "bangalore",
      "hyderabad",
      "chennai",
      "pune",
      "kolkata",
      "ahmedabad",
    ],
  },
  { code: "TR", aliases: ["turkey", "türkiye", "turkiye", "istanbul", "ankara", "izmir"] },
  { code: "CN", aliases: ["china", "beijing", "shanghai", "shenzhen", "guangzhou"] },
  { code: "NG", aliases: ["nigeria", "lagos", "abuja"] },
  { code: "PK", aliases: ["pakistan", "karachi", "lahore", "islamabad"] },
  { code: "BD", aliases: ["bangladesh", "dhaka"] },
  { code: "NP", aliases: ["nepal", "kathmandu"] },
  { code: "LK", aliases: ["sri lanka", "colombo"] },
  { code: "VN", aliases: ["vietnam", "viet nam", "hanoi", "ho chi minh city"] },
  { code: "PH", aliases: ["philippines", "manila"] },
  { code: "ID", aliases: ["indonesia", "jakarta"] },
  { code: "MY", aliases: ["malaysia", "kuala lumpur"] },
  { code: "KR", aliases: ["south korea", "korea", "seoul"] },
  { code: "JP", aliases: ["japan", "tokyo", "osaka"] },
  { code: "BR", aliases: ["brazil", "brasil", "são paulo", "sao paulo", "rio de janeiro"] },
  { code: "MX", aliases: ["mexico", "méxico", "mexico city"] },
  { code: "CO", aliases: ["colombia", "bogotá", "bogota"] },
  { code: "FR", aliases: ["france", "paris", "lyon"] },
  { code: "ES", aliases: ["spain", "españa", "madrid", "barcelona"] },
  { code: "IT", aliases: ["italy", "italia", "rome", "milan"] },
  { code: "PT", aliases: ["portugal", "lisbon", "porto"] },
  { code: "PL", aliases: ["poland", "warsaw", "kraków", "krakow"] },
  { code: "KE", aliases: ["kenya", "nairobi"] },
  { code: "GH", aliases: ["ghana", "accra"] },
  { code: "ZA", aliases: ["south africa", "johannesburg", "cape town"] },
  { code: "EG", aliases: ["egypt", "cairo"] },
  { code: "SA", aliases: ["saudi arabia", "riyadh", "jeddah"] },
];

const byAlias = (word: string): string | null =>
  NAMES.find((n) => n.aliases.includes(word))?.code ?? null;

/**
 * ISO code of the country a place text names, or null when Landed cannot tell.
 * States and provinces work for the US, Canada, the UK and Australia ("Austin, TX" is the US).
 */
export function countryOf(place: string): string | null {
  const known = countryForDestination(place);
  if (known !== null) return known.code;
  const parts = place
    .toLowerCase()
    .split(/[,;/]+/)
    .map((part) => part.trim())
    .filter((part) => part !== "");
  const last = parts.at(-1);
  if (last === undefined) return null;
  return byAlias(last) ?? (parts.length > 1 ? byAlias(parts[0] ?? "") : null);
}

/** The guide country a destination points at, when Landed has visa, housing and rule content for it. */
export function guideCountryOf(place: string): GuideCountry | null {
  const code = countryOf(place);
  return GUIDE_COUNTRIES.find((c) => c === code) ?? null;
}

export type MoveScope = "DOMESTIC" | "INTERNATIONAL" | "UNKNOWN";

/** Domestic only when both ends name the same country; a place Landed cannot read is UNKNOWN. */
export function moveScope(origin: string, destination: string): MoveScope {
  const from = countryOf(origin);
  const to = countryOf(destination);
  if (from === null || to === null) {
    // "Austin, Texas" to "Austin, Texas" or the same last word on both sides is still one country.
    const tail = (s: string) => s.toLowerCase().split(",").at(-1)?.trim() ?? "";
    return tail(origin) !== "" && tail(origin) === tail(destination) ? "DOMESTIC" : "UNKNOWN";
  }
  return from === to ? "DOMESTIC" : "INTERNATIONAL";
}
