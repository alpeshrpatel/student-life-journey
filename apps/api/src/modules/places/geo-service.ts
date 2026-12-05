import { z } from "zod";
import type { Logger } from "../../shared/logger.js";
import type { BudgetService } from "../usage/ports.js";
import type { GeocodeCache, GeocodeResult, Geocoder } from "./ports.js";

const DAY = 24 * 60 * 60 * 1000;
const FOUND_TTL = 180 * DAY;
const NOT_FOUND_TTL = 7 * DAY;

const AUTO_TTL = 30 * DAY;
const GeocodeResultSchema = z.object({
  lat: z.number(),
  lng: z.number(),
  label: z.string(),
  countryCode: z.string().nullable(),
  timeZone: z.string().nullable(),
});
const AutoCachedSchema = z.object({ suggestions: z.array(GeocodeResultSchema).max(5) });

const CachedSchema = z.union([
  z.object({ none: z.literal(true) }),
  z.object({
    lat: z.number(),
    lng: z.number(),
    label: z.string(),
    countryCode: z.string().nullable(),
    timeZone: z.string().nullable(),
  }),
]);

export const geocodeKey = (text: string): string =>
  `geocode:v1:${text.trim().toLowerCase().replace(/\s+/g, " ")}`;

/** Cache, then credit gate, then provider, then cache (cache-aside). */
export class GeoService {
  constructor(
    private readonly deps: {
      geocoder: Geocoder;
      cache: GeocodeCache;
      budget: BudgetService;
      clock: { now(): number };
      logger?: Logger;
    },
  ) {}

  async geocode(text: string): Promise<GeocodeResult | null> {
    if (!/[\p{L}\p{N}]/u.test(text)) return null;
    const { geocoder, cache, budget, clock, logger } = this.deps;
    // The demo geocoder is free and fixed, so it neither uses credits nor fills the cache.
    if (geocoder.id === "demo") return geocoder.geocode(text);

    const key = geocodeKey(text);
    const now = clock.now();
    const cached = CachedSchema.safeParse(await cache.get(key, now));
    if (cached.success) return "none" in cached.data ? null : cached.data;

    const credit = await budget.consume("global", "geo_credits", 1);
    if (!credit.allowed) {
      logger?.log("warn", { event: "geo_credits_exhausted" });
      return null;
    }
    const result = await geocoder.geocode(text);
    await cache.put(key, result ?? { none: true }, now, result ? FOUND_TTL : NOT_FOUND_TTL);
    return result;
  }

  /**
   * City suggestions for a typed prefix. Never throws: when the lookup is unavailable, over a limit or out of
   * credits the answer is an empty list, so the form keeps accepting free text.
   */
  async autocomplete(userId: string, q: string): Promise<GeocodeResult[]> {
    const { geocoder, cache, budget, clock, logger } = this.deps;
    if (geocoder.id === "demo") return geocoder.autocomplete(q);

    const key = `auto:v1:${q.trim().toLowerCase().replace(/\s+/g, " ")}`;
    const now = clock.now();
    const cached = AutoCachedSchema.safeParse(await cache.get(key, now));
    if (cached.success) return cached.data.suggestions;

    try {
      if (!(await budget.consume(userId, "geo_calls")).allowed) return [];
      if (!(await budget.consume("global", "geo_credits", 1)).allowed) {
        logger?.log("warn", { event: "geo_credits_exhausted" });
        return [];
      }
      const suggestions = (await geocoder.autocomplete(q)).slice(0, 5);
      await cache.put(key, { suggestions }, now, AUTO_TTL);
      // Choosing a suggestion later geocodes from the cache at no extra credit.
      for (const s of suggestions) await cache.put(geocodeKey(s.label), s, now, FOUND_TTL);
      return suggestions;
    } catch (e) {
      logger?.log("warn", {
        event: "geo_autocomplete_failed",
        error: e instanceof Error ? e.name : "unknown",
      });
      return [];
    }
  }
}
