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
}

export interface Country {
  id: string;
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
        name: "United States",
        cities: [
          { id: "seattle", name: "Seattle", lat: 47.6, lon: -122.3, guide: "seattle" },
          { id: "bay-area", name: "Bay Area", lat: 37.8, lon: -122.4, guide: "bay-area" },
          { id: "los-angeles", name: "Los Angeles", lat: 34.1, lon: -118.2, guide: "los-angeles" },
          { id: "phoenix", name: "Phoenix", lat: 33.4, lon: -112.1, guide: "phoenix" },
          { id: "dallas", name: "Dallas", lat: 32.8, lon: -96.8, guide: "dallas" },
          { id: "chicago", name: "Chicago", lat: 41.9, lon: -87.6, guide: "chicago" },
          { id: "new-york", name: "New York", lat: 40.7, lon: -74.0, guide: "new-york" },
          { id: "boston", name: "Boston", lat: 42.4, lon: -71.1, guide: "boston" },
        ],
      },
      {
        id: "canada",
        name: "Canada",
        cities: [
          { id: "vancouver", name: "Vancouver", lat: 49.3, lon: -123.1 },
          { id: "toronto", name: "Toronto", lat: 43.7, lon: -79.4 },
          { id: "montreal", name: "Montreal", lat: 45.5, lon: -73.6 },
        ],
      },
      {
        id: "mexico",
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
        name: "Brazil",
        cities: [{ id: "sao-paulo", name: "São Paulo", lat: -23.6, lon: -46.6 }],
      },
      {
        id: "chile",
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
        name: "United Kingdom",
        cities: [
          { id: "london", name: "London", lat: 51.5, lon: -0.1 },
          { id: "manchester", name: "Manchester", lat: 53.5, lon: -2.2 },
        ],
      },
      {
        id: "ireland",
        name: "Ireland",
        cities: [{ id: "dublin", name: "Dublin", lat: 53.3, lon: -6.3 }],
      },
      {
        id: "netherlands",
        name: "Netherlands",
        cities: [{ id: "amsterdam", name: "Amsterdam", lat: 52.4, lon: 4.9 }],
      },
      {
        id: "france",
        name: "France",
        cities: [{ id: "paris", name: "Paris", lat: 48.9, lon: 2.4 }],
      },
      {
        id: "germany",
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
        name: "Kenya",
        cities: [{ id: "nairobi", name: "Nairobi", lat: -1.3, lon: 36.8 }],
      },
      {
        id: "south-africa",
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
        id: "united-arab-emirates",
        name: "United Arab Emirates",
        cities: [{ id: "dubai", name: "Dubai", lat: 25.2, lon: 55.3 }],
      },
      {
        id: "india",
        name: "India",
        cities: [
          { id: "delhi", name: "Delhi", lat: 28.6, lon: 77.2 },
          { id: "mumbai", name: "Mumbai", lat: 19.1, lon: 72.9 },
          { id: "pune", name: "Pune", lat: 18.5, lon: 73.9 },
          { id: "bengaluru", name: "Bengaluru", lat: 13.0, lon: 77.6 },
        ],
      },
      {
        id: "singapore",
        name: "Singapore",
        cities: [{ id: "singapore", name: "Singapore", lat: 1.4, lon: 103.8 }],
      },
      {
        id: "japan",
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
        name: "Australia",
        cities: [
          { id: "sydney", name: "Sydney", lat: -33.9, lon: 151.2 },
          { id: "melbourne", name: "Melbourne", lat: -37.8, lon: 145.0 },
        ],
      },
      {
        id: "new-zealand",
        name: "New Zealand",
        cities: [{ id: "auckland", name: "Auckland", lat: -36.8, lon: 174.8 }],
      },
    ],
  },
];

/** Every city, with its continent and country. */
export const allPlaces = continents.flatMap((continent) =>
  continent.countries.flatMap((country) =>
    country.cities.map((city) => ({ ...city, continent: continent.id, country: country.name })),
  ),
);
