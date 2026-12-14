/**
 * The shapes behind the Destinations map and the country pages, and the small builders the data
 * files use so each city or country is one short line. Rules for the data: docs/plan/site/DESTINATIONS.md.
 */

/** A name and the official page it opens. Every URL is opened by `scripts/check-destination-links.mjs`. */
export interface Link {
  name: string;
  url: string;
}

export interface Place {
  id: string;
  name: string;
  /** City centre, rounded to 0.1°, for placing the pin. Checked against Wikipedia by `scripts/check-destination-coordinates.mjs`. */
  lat: number;
  lon: number;
  /** A `cities.ts` id: this city has a guide under /city-guides. */
  guide?: string;
  /** Put the pin's name on the left where a neighbour's name would cover it. */
  labelLeft?: boolean;
  /** Put the pin's name above the pin, for a pin in a tight cluster. */
  labelAbove?: boolean;
  /** The Wikipedia article for the city when its name alone is ambiguous (the photo comes from it). */
  wiki?: string;
  /** A Wikimedia Commons search that finds a better photo than the article's lead picture. */
  shot?: string;
  /** The city government's own website. */
  site?: string;
  /** Universities, each with its own website. */
  unis: readonly Link[];
}

/** The official pages a country page sends people to. */
export interface CountryLinks {
  gov: Link;
  visa: Link;
  study?: Link;
  stats: Link;
}

export interface Country {
  id: string;
  /** ISO 3166-1 alpha-2, lower case: the flag is `/flags/<code>.svg` (country-flag-icons, MIT). */
  code: string;
  name: string;
  /** ISO 4217 code. The official currency name is fetched from the ISO 4217 list and checked against it. */
  currency: string;
  /** A Wikimedia Commons search for the country's photo: one famous place, not a map or a flag. */
  view: string;
  links: CountryLinks;
  cities: readonly Place[];
}

export interface Continent {
  id: string;
  name: string;
  countries: readonly Country[];
}

/** "São Paulo" becomes "sao-paulo". */
export const slug = (name: string): string =>
  name
    .replace(/[łŁ]/g, "l")
    .replace(/[øØ]/g, "o")
    .replace(/[đĐ]/g, "d")
    .replace(/ß/g, "ss")
    .replace(/[æÆ]/g, "ae")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

type Pair = readonly [name: string, url: string];
const link = ([name, url]: Pair): Link => ({ name, url });

interface CityExtra {
  /** Only when the name does not make a good id. */
  id?: string;
  guide?: string;
  labelLeft?: boolean;
  labelAbove?: boolean;
  wiki?: string;
  shot?: string;
  site?: string;
  unis?: readonly Pair[];
}

export function city(name: string, lat: number, lon: number, extra: CityExtra = {}): Place {
  const { id, unis = [], ...rest } = extra;
  return { id: id ?? slug(name), name, lat, lon, ...rest, unis: unis.map(link) };
}

export function country(
  code: string,
  name: string,
  currency: string,
  view: string,
  links: {
    gov: Pair;
    visa: Pair;
    study?: Pair;
    stats: Pair;
  },
  cities: readonly Place[],
): Country {
  return {
    id: slug(name),
    code,
    name,
    currency,
    view,
    links: {
      gov: link(links.gov),
      visa: link(links.visa),
      ...(links.study ? { study: link(links.study) } : {}),
      stats: link(links.stats),
    },
    cities,
  };
}
