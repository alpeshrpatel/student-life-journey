/**
 * The Destinations map: continents, their countries and cities. A city with `guide` set has a page
 * under /city-guides (its id is a `cities.ts` id); the rest show "Guide coming soon".
 * Coordinates are city centres, rounded, for placing pins only.
 */
export interface Place {
  id: string;
  name: string;
  lat: number;
  lon: number;
  /** A `cities.ts` id: this city has a guide. */
  guide?: string;
  /** Put the name on the left of the pin where a neighbour's name would cover it. */
  labelLeft?: boolean;
  /** Put the name above the pin, for a pin in a tight cluster. */
  labelAbove?: boolean;
}

export interface Country {
  id: string;
  /** ISO 3166-1 alpha-2, lower case: the flag is `/flags/<code>.svg` (country-flag-icons, MIT). */
  code: string;
  name: string;
  cities: readonly Place[];
}

export interface Continent {
  id: string;
  name: string;
  countries: readonly Country[];
}

export const continents: readonly Continent[] = [
  {
    id: "north-america",
    name: "North America",
    countries: [
      {
        id: "united-states",
        code: "us",
        name: "United States",
        cities: [
          {
            id: "new-york",
            name: "New York",
            lat: 40.7,
            lon: -74.0,
            labelLeft: true,
            guide: "new-york",
          },
          {
            id: "los-angeles",
            name: "Los Angeles",
            lat: 34.1,
            lon: -118.2,
            labelLeft: true,
            guide: "los-angeles",
          },
          { id: "bay-area", name: "Bay Area", lat: 37.8, lon: -122.4, guide: "bay-area" },
          { id: "boston", name: "Boston", lat: 42.4, lon: -71.1, guide: "boston" },
          {
            id: "chicago",
            name: "Chicago",
            lat: 41.9,
            lon: -87.6,
            labelLeft: true,
            guide: "chicago",
          },
          { id: "seattle", name: "Seattle", lat: 47.6, lon: -122.3, guide: "seattle" },
          { id: "dallas", name: "Dallas", lat: 32.8, lon: -96.8, guide: "dallas" },
          { id: "phoenix", name: "Phoenix", lat: 33.4, lon: -112.1, guide: "phoenix" },
        ],
      },
      {
        id: "canada",
        code: "ca",
        name: "Canada",
        cities: [
          {
            id: "toronto",
            name: "Toronto",
            lat: 43.7,
            lon: -79.4,
            labelLeft: true,
            guide: "toronto",
          },
          { id: "vancouver", name: "Vancouver", lat: 49.3, lon: -123.1, labelLeft: true },
          { id: "montreal", name: "Montreal", lat: 45.5, lon: -73.6 },
        ],
      },
      {
        id: "mexico",
        code: "mx",
        name: "Mexico",
        cities: [{ id: "mexico-city", name: "Mexico City", lat: 19.4, lon: -99.1 }],
      },
    ],
  },
  {
    id: "south-america",
    name: "South America",
    countries: [
      {
        id: "brazil",
        code: "br",
        name: "Brazil",
        cities: [{ id: "sao-paulo", name: "São Paulo", lat: -23.6, lon: -46.6 }],
      },
      {
        id: "chile",
        code: "cl",
        name: "Chile",
        cities: [{ id: "santiago", name: "Santiago", lat: -33.4, lon: -70.7 }],
      },
    ],
  },
  {
    id: "europe",
    name: "Europe",
    countries: [
      {
        id: "united-kingdom",
        code: "gb",
        name: "United Kingdom",
        cities: [
          { id: "london", name: "London", lat: 51.5, lon: -0.1, guide: "london" },
          { id: "manchester", name: "Manchester", lat: 53.5, lon: -2.2, labelAbove: true },
        ],
      },
      {
        id: "ireland",
        code: "ie",
        name: "Ireland",
        cities: [
          { id: "dublin", name: "Dublin", lat: 53.3, lon: -6.3 },
          { id: "cork", name: "Cork", lat: 51.9, lon: -8.5 },
        ],
      },
      {
        id: "netherlands",
        code: "nl",
        name: "Netherlands",
        cities: [
          { id: "amsterdam", name: "Amsterdam", lat: 52.4, lon: 4.9, labelAbove: true },
          { id: "rotterdam", name: "Rotterdam", lat: 51.9, lon: 4.5 },
        ],
      },
      {
        id: "france",
        code: "fr",
        name: "France",
        cities: [{ id: "paris", name: "Paris", lat: 48.9, lon: 2.4 }],
      },
      {
        id: "germany",
        code: "de",
        name: "Germany",
        cities: [
          { id: "berlin", name: "Berlin", lat: 52.5, lon: 13.4 },
          { id: "munich", name: "Munich", lat: 48.1, lon: 11.6 },
        ],
      },
    ],
  },
  {
    id: "africa",
    name: "Africa",
    countries: [
      {
        id: "kenya",
        code: "ke",
        name: "Kenya",
        cities: [{ id: "nairobi", name: "Nairobi", lat: -1.3, lon: 36.8 }],
      },
      {
        id: "south-africa",
        code: "za",
        name: "South Africa",
        cities: [{ id: "cape-town", name: "Cape Town", lat: -33.9, lon: 18.4 }],
      },
    ],
  },
  {
    id: "asia",
    name: "Asia",
    countries: [
      {
        id: "turkey",
        code: "tr",
        name: "Turkey",
        cities: [
          { id: "istanbul", name: "Istanbul", lat: 41.0, lon: 29.0, labelLeft: true },
          { id: "ankara", name: "Ankara", lat: 39.9, lon: 32.9 },
        ],
      },
      {
        id: "united-arab-emirates",
        code: "ae",
        name: "United Arab Emirates",
        cities: [
          { id: "dubai", name: "Dubai", lat: 25.2, lon: 55.3 },
          { id: "abu-dhabi", name: "Abu Dhabi", lat: 24.5, lon: 54.4, labelLeft: true },
        ],
      },
      {
        id: "india",
        code: "in",
        name: "India",
        cities: [
          { id: "delhi", name: "Delhi", lat: 28.6, lon: 77.2 },
          { id: "mumbai", name: "Mumbai", lat: 19.1, lon: 72.9, labelLeft: true },
          { id: "pune", name: "Pune", lat: 18.5, lon: 73.9 },
          { id: "bengaluru", name: "Bengaluru", lat: 13.0, lon: 77.6 },
        ],
      },
      {
        id: "singapore",
        code: "sg",
        name: "Singapore",
        cities: [{ id: "singapore", name: "Singapore", lat: 1.4, lon: 103.8 }],
      },
      {
        id: "japan",
        code: "jp",
        name: "Japan",
        cities: [{ id: "tokyo", name: "Tokyo", lat: 35.7, lon: 139.7 }],
      },
    ],
  },
  {
    id: "oceania",
    name: "Oceania",
    countries: [
      {
        id: "australia",
        code: "au",
        name: "Australia",
        cities: [
          { id: "sydney", name: "Sydney", lat: -33.9, lon: 151.2, guide: "sydney" },
          { id: "melbourne", name: "Melbourne", lat: -37.8, lon: 145.0 },
        ],
      },
      {
        id: "new-zealand",
        code: "nz",
        name: "New Zealand",
        cities: [
          { id: "auckland", name: "Auckland", lat: -36.8, lon: 174.8 },
          { id: "wellington", name: "Wellington", lat: -41.3, lon: 174.8 },
        ],
      },
    ],
  },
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
  { from: "singapore", to: "sydney" },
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
      code: country.code,
    })),
  ),
);
