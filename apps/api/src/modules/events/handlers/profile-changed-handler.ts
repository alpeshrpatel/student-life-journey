import type { GeoService } from "../../places/geo-service.js";
import type { RelocationRepository } from "../../relocation/ports.js";
import type { DomainEvent } from "../events.js";
import type { EventHandler, OutboxDispatcher } from "../outbox-dispatcher.js";

/** What the geocoding handler needs from the container. */
export interface GeoHandlerContainer {
  relocationRepo: RelocationRepository;
  geo: GeoService;
}

type ProfileEvent = Extract<DomainEvent, { type: "OnboardingCompleted" | "RelocationChanged" }>;

/**
 * Fills in the destination's coordinates, country and time zone when the profile has none.
 * Idempotent (does nothing when coordinates exist). A `null` result is fine: the app keeps
 * working in UTC without coordinates. An upstream failure throws, so the outbox retries.
 */
export function registerProfileChangedHandler<C extends GeoHandlerContainer>(
  dispatcher: OutboxDispatcher<C>,
): void {
  const handle: EventHandler<ProfileEvent, C> = async (event, { container }) => {
    const profile = await container.relocationRepo.findByUser(event.userId);
    if (profile?.destinationLat !== null) return;
    const geo = await container.geo.geocode(profile.destination);
    if (geo === null) return;
    await container.relocationRepo.setDestinationGeo(event.userId, {
      lat: geo.lat,
      lng: geo.lng,
      countryCode: geo.countryCode,
      timeZone: geo.timeZone,
    });
  };
  dispatcher.register("OnboardingCompleted", handle);
  dispatcher.register("RelocationChanged", handle);
}
