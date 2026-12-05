import { z } from "zod";
import type {
  GeoPoint,
  PlaceCategory,
  PlacesProvider,
  ProviderPlace,
} from "../../modules/places/ports.js";
import { UpstreamUnavailableError } from "../../shared/errors.js";
import { geoapifyGet, type GeoapifyOptions } from "./geoapify-client.js";

/** Geoapify category lists (https://apidocs.geoapify.com/docs/places/#categories). */
export const GEOAPIFY_CATEGORIES: Record<PlaceCategory, string> = {
  GROCERY: "commercial.supermarket,commercial.convenience",
  PHARMACY: "healthcare.pharmacy",
  HEALTHCARE: "healthcare.clinic_or_praxis,healthcare.hospital",
  TRANSIT: "public_transport",
  LAUNDRY: "service.cleaning.laundry",
};

const ResponseSchema = z.object({
  features: z
    .array(
      z.object({
        properties: z.object({
          place_id: z.string().optional(),
          name: z.string().optional(),
          formatted: z.string().optional(),
          lat: z.number(),
          lon: z.number(),
        }),
      }),
    )
    .default([]),
});

export class GeoapifyPlacesProvider implements PlacesProvider {
  readonly id = "geoapify" as const;
  readonly sourceLabel = "Geoapify · OpenStreetMap";
  constructor(private readonly options: GeoapifyOptions) {}

  async search(
    category: PlaceCategory,
    centre: GeoPoint,
    radiusMeters: number,
  ): Promise<ProviderPlace[]> {
    const json = await geoapifyGet(
      "/v2/places",
      {
        categories: GEOAPIFY_CATEGORIES[category],
        filter: `circle:${String(centre.lng)},${String(centre.lat)},${String(radiusMeters)}`,
        bias: `proximity:${String(centre.lng)},${String(centre.lat)}`,
        limit: 20,
        lang: "en",
      },
      this.options,
    );
    const parsed = ResponseSchema.safeParse(json);
    if (!parsed.success) throw new UpstreamUnavailableError("Geoapify");
    const places: ProviderPlace[] = [];
    for (const { properties: p } of parsed.data.features) {
      const name = p.name?.trim();
      if (name === undefined || name === "" || p.place_id === undefined) continue;
      places.push({
        provider: this.id,
        externalId: p.place_id,
        name,
        category,
        address: p.formatted ?? "",
        lat: p.lat,
        lng: p.lon,
      });
    }
    return places;
  }
}
