import type {
  EssentialPlacesResponse,
  SavePlaceRequest,
  SavedPlaceDto,
  SavedPlacesResponse,
} from "@slj/contracts";
import { haversineMeters } from "@slj/domain";
import {
  ConflictError,
  NotFoundError,
  OnboardingRequiredError,
  UpstreamUnavailableError,
} from "../../shared/errors.js";
import type { SessionUser } from "../identity/ports.js";
import type { RelocationRepository } from "../relocation/ports.js";
import type { BudgetService } from "../usage/ports.js";
import type { CachedPlaces } from "./cached-places.js";
import { MAX_SAVED_PLACES } from "./ports.js";
import type { PlaceCategory, SavedPlaceRecord, SavedPlaceRepository } from "./ports.js";

const MAX_PLACES = 8;

export class PlacesService {
  constructor(
    private readonly deps: {
      relocation: RelocationRepository;
      places: CachedPlaces;
      budget: BudgetService;
      saved: SavedPlaceRepository;
      clock: { now(): number };
      newId?: () => string;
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

  async listSaved(userId: string): Promise<SavedPlacesResponse> {
    return { places: (await this.deps.saved.list(userId)).map(toSavedDto) };
  }

  /** `created` is false when the place was already saved: the same row comes back. */
  async save(
    userId: string,
    input: SavePlaceRequest,
  ): Promise<{ place: SavedPlaceDto; created: boolean }> {
    const id = (this.deps.newId ?? (() => crypto.randomUUID()))();
    const stored = await this.deps.saved.saveWithinLimit({
      id,
      userId,
      provider: input.provider,
      externalId: input.externalId,
      name: input.name,
      category: input.category,
      address: input.address,
      lat: input.lat,
      lng: input.lng,
      savedAt: this.deps.clock.now(),
    });
    if (stored === null) {
      throw new ConflictError(`You can save up to ${String(MAX_SAVED_PLACES)} places.`);
    }
    return { place: toSavedDto(stored), created: stored.id === id };
  }

  async removeSaved(userId: string, id: string): Promise<void> {
    if (!(await this.deps.saved.remove(userId, id))) throw new NotFoundError("Saved place");
  }
}

function toSavedDto(r: SavedPlaceRecord): SavedPlaceDto {
  return {
    id: r.id,
    provider: r.provider,
    externalId: r.externalId,
    name: r.name,
    category: r.category,
    address: r.address,
    lat: r.lat,
    lng: r.lng,
    savedAt: new Date(r.savedAt).toISOString(),
  };
}
