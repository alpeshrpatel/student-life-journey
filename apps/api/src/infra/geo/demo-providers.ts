import type {
  GeoPoint,
  GeocodeResult,
  Geocoder,
  PlaceCategory,
  PlacesProvider,
  ProviderPlace,
} from "../../modules/places/ports.js";

const city = (
  label: string,
  lat: number,
  lng: number,
  countryCode: string,
  timeZone: string,
): GeocodeResult => ({ label, lat, lng, countryCode, timeZone });

/** Twelve cities, so the app works with no key. Anything else is "not found". */
const CITIES: Record<string, GeocodeResult> = {
  phoenix: city("Phoenix, Arizona, United States", 33.4484, -112.074, "US", "America/Phoenix"),
  chicago: city("Chicago, Illinois, United States", 41.8781, -87.6298, "US", "America/Chicago"),
  "new york": city("New York, United States", 40.7128, -74.006, "US", "America/New_York"),
  london: city("London, United Kingdom", 51.5074, -0.1278, "GB", "Europe/London"),
  toronto: city("Toronto, Ontario, Canada", 43.6532, -79.3832, "CA", "America/Toronto"),
  berlin: city("Berlin, Germany", 52.52, 13.405, "DE", "Europe/Berlin"),
  sydney: city("Sydney, Australia", -33.8688, 151.2093, "AU", "Australia/Sydney"),
  singapore: city("Singapore", 1.3521, 103.8198, "SG", "Asia/Singapore"),
  madrid: city("Madrid, Spain", 40.4168, -3.7038, "ES", "Europe/Madrid"),
  "mexico city": city("Mexico City, Mexico", 19.4326, -99.1332, "MX", "America/Mexico_City"),
  bengaluru: city("Bengaluru, India", 12.9716, 77.5946, "IN", "Asia/Kolkata"),
  shanghai: city("Shanghai, China", 31.2304, 121.4737, "CN", "Asia/Shanghai"),
};

export class DemoGeocoder implements Geocoder {
  readonly id = "demo" as const;

  geocode(text: string): Promise<GeocodeResult | null> {
    const words = text.trim().toLowerCase().replace(/\s+/g, " ");
    const exact = CITIES[words];
    if (exact !== undefined) return Promise.resolve(exact);
    // "Phoenix, USA" and "Phoenix, AZ": match on the part before the first comma.
    const head = words.split(",")[0]?.trim() ?? "";
    return Promise.resolve(CITIES[head] ?? null);
  }

  autocomplete(text: string): Promise<GeocodeResult[]> {
    const prefix = text.trim().toLowerCase().replace(/\s+/g, " ");
    return Promise.resolve(
      Object.entries(CITIES)
        .filter(([key]) => key.startsWith(prefix))
        .map(([, value]) => value)
        .slice(0, 5),
    );
  }
}

const DEMO_WORDS: Record<PlaceCategory, string> = {
  GROCERY: "Grocery",
  PHARMACY: "Pharmacy",
  HEALTHCARE: "Clinic",
  TRANSIT: "Transit Stop",
  LAUNDRY: "Laundry",
};
/** Fixed offsets in degrees (roughly 250 m, 550 m and 1 km), so demo results are stable. */
const DEMO_OFFSETS: readonly [number, number][] = [
  [0.0022, 0.0011],
  [-0.0035, 0.0034],
  [0.0061, -0.0062],
];

/** Three plainly named places per category: obviously not real. */
export class DemoPlacesProvider implements PlacesProvider {
  readonly id = "demo" as const;
  readonly sourceLabel = "Demo data";

  search(category: PlaceCategory, centre: GeoPoint): Promise<ProviderPlace[]> {
    return Promise.resolve(
      DEMO_OFFSETS.map(([dLat, dLng], i) => ({
        provider: this.id,
        externalId: `demo-${category}-${String(i + 1)}`,
        name: `Demo ${DEMO_WORDS[category]} ${String(i + 1)}`,
        category,
        address: "Demo data: not a real place",
        lat: centre.lat + dLat,
        lng: centre.lng + dLng,
      })),
    );
  }
}
