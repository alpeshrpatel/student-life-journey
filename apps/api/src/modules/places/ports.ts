export interface GeoPoint {
  lat: number;
  lng: number;
}
export interface GeocodeResult extends GeoPoint {
  label: string;
  countryCode: string | null;
  timeZone: string | null;
}
export interface Geocoder {
  readonly id: "geoapify" | "demo";
  /** `null` when the place is not found. Throws `UpstreamUnavailableError` when the provider cannot answer. */
  geocode(text: string): Promise<GeocodeResult | null>;
}
export interface GeocodeCache {
  /** The stored payload, or `null` when absent or expired. */
  get(key: string, now: number): Promise<unknown>;
  put(key: string, payload: unknown, now: number, ttlMs: number): Promise<void>;
}

export type PlaceCategory = "GROCERY" | "PHARMACY" | "HEALTHCARE" | "TRANSIT" | "LAUNDRY";
export const PLACE_CATEGORIES: readonly PlaceCategory[] = [
  "GROCERY",
  "PHARMACY",
  "HEALTHCARE",
  "TRANSIT",
  "LAUNDRY",
];

export interface ProviderPlace {
  provider: string;
  externalId: string;
  name: string;
  category: PlaceCategory;
  address: string;
  lat: number;
  lng: number;
}

export interface PlacesProvider {
  readonly id: "geoapify" | "demo";
  /** Shown to the user next to every result. */
  readonly sourceLabel: string;
  /** Throws `UpstreamUnavailableError` when the provider cannot answer. */
  search(category: PlaceCategory, centre: GeoPoint, radiusMeters: number): Promise<ProviderPlace[]>;
}

export interface PlaceCache {
  /** `null` when absent or expired. */
  get(
    provider: string,
    category: string,
    cell: string,
    now: number,
  ): Promise<{ places: ProviderPlace[]; fetchedAt: number } | null>;
  put(
    provider: string,
    category: string,
    cell: string,
    places: ProviderPlace[],
    now: number,
    ttlMs: number,
  ): Promise<void>;
}
