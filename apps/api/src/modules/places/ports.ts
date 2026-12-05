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
