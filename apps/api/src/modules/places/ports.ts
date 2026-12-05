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
  /** Up to 5 cities matching the typed prefix. Throws `UpstreamUnavailableError` when the provider cannot answer. */
  autocomplete(text: string): Promise<GeocodeResult[]>;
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

export const MAX_SAVED_PLACES = 50;

export interface SavedPlaceRecord extends ProviderPlace {
  id: string;
  userId: string;
  savedAt: number;
}

export interface SavedPlaceRepository {
  /** Newest first. */
  list(userId: string): Promise<SavedPlaceRecord[]>;
  /**
   * Inserts unless the user already has this (provider, externalId) or holds the maximum, then returns the row
   * stored for that key (or null when the limit stopped it). One database round trip.
   */
  saveWithinLimit(record: SavedPlaceRecord): Promise<SavedPlaceRecord | null>;
  /** True when a row of this user was deleted. */
  remove(userId: string, id: string): Promise<boolean>;
}
