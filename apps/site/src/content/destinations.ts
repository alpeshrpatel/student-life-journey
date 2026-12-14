/**
 * The Destinations map: continents, their countries and cities. A city with `guide` set has a page
 * under /city-guides (its id is a `cities.ts` id). Every country has a page under /destinations
 * with facts and official links. Coordinates are city centres, rounded, for placing pins only.
 * The places themselves live in `places/<continent>.ts`; rules for them: docs/plan/site/DESTINATIONS.md.
 */
import { africa } from "./places/africa.ts";
import { asia } from "./places/asia.ts";
import { europe } from "./places/europe.ts";
import { northAmerica } from "./places/north-america.ts";
import { oceania } from "./places/oceania.ts";
import { southAmerica } from "./places/south-america.ts";
import type { Continent } from "./places/types.ts";

export type { Continent, Country, Link, Place } from "./places/types.ts";

export const continents: readonly Continent[] = [
  { id: "north-america", name: "North America", countries: northAmerica },
  { id: "south-america", name: "South America", countries: southAmerica },
  { id: "europe", name: "Europe", countries: europe },
  { id: "africa", name: "Africa", countries: africa },
  { id: "asia", name: "Asia", countries: asia },
  { id: "oceania", name: "Oceania", countries: oceania },
];

/** The country cards on Home, in order: where people most often move. */
export const popular = [
  "canada",
  "united-kingdom",
  "united-states",
  "united-arab-emirates",
  "australia",
  "germany",
  "ireland",
  "new-zealand",
  "netherlands",
  "singapore",
  "turkey",
  "france",
] as const;

/** Routes flown across the world map on /destinations: popular moves, each landing on a city guide. */
export const flights = [
  { from: "delhi", to: "new-york" },
  { from: "mumbai", to: "london" },
  { from: "singapore-city", to: "sydney" },
  { from: "sao-paulo", to: "toronto" },
] as const;

export const allCountries = continents.flatMap((continent) => continent.countries);

/** Every city, with its continent and country. */
export const allPlaces = continents.flatMap((continent) =>
  continent.countries.flatMap((country) =>
    country.cities.map((city) => ({
      ...city,
      continent: continent.id,
      country: country.name,
      countryId: country.id,
      code: country.code,
    })),
  ),
);
