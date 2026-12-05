import type { EssentialPlacesResponse } from "@slj/contracts";
import { haversineMeters } from "@slj/domain";
import { OnboardingRequiredError, UpstreamUnavailableError } from "../../shared/errors.js";
import type { SessionUser } from "../identity/ports.js";
import type { RelocationRepository } from "../relocation/ports.js";
import type { BudgetService } from "../usage/ports.js";
import type { CachedPlaces } from "./cached-places.js";
import type { PlaceCategory } from "./ports.js";

const MAX_PLACES = 8;

export class PlacesService {
  constructor(
    private readonly deps: {
      relocation: RelocationRepository;
      places: CachedPlaces;
      budget: BudgetService;
    },
  ) {}

  /**
   * Nearby essentials with distance and source. The centre comes from the stored profile only (never from
   * the client). Nothing is saved per user. A provider failure or an exhausted limit is `unavailable` with HTTP 200:
   * the rest of the app works.
   */
  async essential(user: SessionUser, category: PlaceCategory): Promise<EssentialPlacesResponse> {
    const profile = await this.deps.relocation.findByUser(user.id);
    if (profile?.onboardingCompletedAt == null) throw new OnboardingRequiredError();
    const home =
      profile.homeLat !== null && profile.homeLng !== null
        ? { lat: profile.homeLat, lng: profile.homeLng }
        : null;
    const centre =
      home ??
      (profile.destinationLat !== null && profile.destinationLng !== null
        ? { lat: profile.destinationLat, lng: profile.destinationLng }
        : null);
    const empty = { category, places: [], source: null, demo: false, fetchedAt: null };
    const nearLabel =
      home !== null && profile.homeLabel !== null ? profile.homeLabel : profile.destination;
    if (centre === null) return { ...empty, status: "no_location", nearLabel: profile.destination };

    let found;
    try {
      found = await this.deps.places.search(category, centre, async () => {
        const r = await this.deps.budget.consume(user.id, "places_upstream");
        return r.allowed;
      });
    } catch (e) {
      if (e instanceof UpstreamUnavailableError)
        return { ...empty, status: "unavailable", nearLabel };
      throw e;
    }
    if (!found.complete) return { ...empty, status: "unavailable", nearLabel };
    const places = found.places
      .map((p) => ({ ...p, distanceMeters: haversineMeters(centre, p) }))
      .sort((a, b) => a.distanceMeters - b.distanceMeters)
      .slice(0, MAX_PLACES);
    return {
      category,
      status: "ok",
      places,
      nearLabel,
      source: found.sourceLabel,
      demo: found.sourceLabel === "Demo data",
      fetchedAt: new Date(found.fetchedAt).toISOString(),
    };
  }
}
