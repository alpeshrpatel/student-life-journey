import { cellCentre, cellOf } from "@slj/domain";
import type { Logger } from "../../shared/logger.js";
import type { BudgetService } from "../usage/ports.js";
import type {
  GeoPoint,
  PlaceCache,
  PlaceCategory,
  PlacesProvider,
  ProviderPlace,
} from "./ports.js";

const DAY = 24 * 60 * 60 * 1000;
export const PLACES_TTL = 30 * DAY;
export const PLACES_EMPTY_TTL = 1 * DAY;
export const SEARCH_RADIUS_METERS = 3000;

export interface CachedSearch {
  places: ProviderPlace[];
  sourceLabel: string;
  /** Epoch ms; for a fresh search, now. */
  fetchedAt: number;
  /** False when the credit gate refused a live call and nothing was cached. */
  complete: boolean;
}

/**
 * Cell cache and credit gate in front of a provider. Searches are made around the cell centre, never
 * the user's exact position, so nearby users share results and no precise location goes upstream.
 */
export class CachedPlaces {
  constructor(
    private readonly deps: {
      provider: PlacesProvider;
      cache: PlaceCache;
      budget: BudgetService;
      clock: { now(): number };
      logger?: Logger;
    },
  ) {}

  /**
   * `beforeUpstream` runs only on a cache miss, before any credit is used; returning false (for example a
   * per-user limit) refuses the live call and nothing is cached.
   */
  async search(
    category: PlaceCategory,
    near: GeoPoint,
    beforeUpstream?: () => Promise<boolean>,
  ): Promise<CachedSearch> {
    const { provider, cache, budget, clock, logger } = this.deps;
    const now = clock.now();
    const cell = cellOf(near);
    const base = { sourceLabel: provider.sourceLabel };
    // Demo data is free and fixed: no credits, no cache.
    if (provider.id === "demo") {
      const places = await provider.search(category, cellCentre(cell), SEARCH_RADIUS_METERS);
      return { ...base, places, fetchedAt: now, complete: true };
    }
    const hit = await cache.get(provider.id, category, cell, now);
    if (hit) return { ...base, places: hit.places, fetchedAt: hit.fetchedAt, complete: true };

    if (beforeUpstream && !(await beforeUpstream())) {
      return { ...base, places: [], fetchedAt: now, complete: false };
    }
    const credit = await budget.consume("global", "geo_credits", 1);
    if (!credit.allowed) {
      logger?.log("warn", { event: "geo_credits_exhausted" });
      return { ...base, places: [], fetchedAt: now, complete: false };
    }
    const places = await provider.search(category, cellCentre(cell), SEARCH_RADIUS_METERS);
    await cache.put(
      provider.id,
      category,
      cell,
      places,
      now,
      places.length === 0 ? PLACES_EMPTY_TTL : PLACES_TTL,
    );
    return { ...base, places, fetchedAt: now, complete: true };
  }
}
