import { z } from "zod";
import type { GeocodeResult, Geocoder } from "../../modules/places/ports.js";
import { UpstreamUnavailableError } from "../../shared/errors.js";
import { geoapifyGet, type GeoapifyOptions } from "./geoapify-client.js";

const ResponseSchema = z.object({
  results: z
    .array(
      z.object({
        lat: z.number(),
        lon: z.number(),
        formatted: z.string(),
        country_code: z.string().optional(),
        timezone: z.object({ name: z.string() }).optional(),
      }),
    )
    .default([]),
});

export class GeoapifyGeocoder implements Geocoder {
  readonly id = "geoapify" as const;
  constructor(private readonly options: GeoapifyOptions) {}

  async geocode(text: string): Promise<GeocodeResult | null> {
    const json = await geoapifyGet(
      "/v1/geocode/search",
      { text, limit: 1, format: "json", lang: "en" },
      this.options,
    );
    const parsed = ResponseSchema.safeParse(json);
    if (!parsed.success) throw new UpstreamUnavailableError("Geoapify");
    const hit = parsed.data.results[0];
    if (hit === undefined) return null;
    return {
      lat: hit.lat,
      lng: hit.lon,
      label: hit.formatted,
      countryCode: hit.country_code === undefined ? null : hit.country_code.toUpperCase(),
      timeZone: hit.timezone?.name ?? null,
    };
  }
}
