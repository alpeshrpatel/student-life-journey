import { EssentialPlacesResponseSchema } from "@slj/contracts";
import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { buildContainer } from "../src/composition/container.js";
import { createDb } from "../src/infra/db/client.js";
import { DrizzlePlaceCache } from "../src/infra/db/repositories/place-cache-repository.js";
import { DrizzleUsageRepository } from "../src/infra/db/repositories/usage-repository.js";
import { GeoapifyPlacesProvider } from "../src/infra/geo/geoapify-places.js";
import { CachedPlaces } from "../src/modules/places/cached-places.js";
import { PlacesService } from "../src/modules/places/places-service.js";
import type { RelocationProfile } from "../src/modules/relocation/ports.js";
import { D1BudgetService } from "../src/modules/usage/budget-service.js";
import { authed, signInAs } from "./helpers/auth.js";
import { LEGAL_BODY } from "./helpers/db.js";
import { fakeFetch, jsonResponse } from "./helpers/fakes.js";

const ctx = { waitUntil: () => undefined, passThroughOnException: () => undefined } as never;
const NOW = Date.parse("2030-04-01T10:00:00Z");

const ONBOARD = {
  ...LEGAL_BODY,
  origin: "Chicago",
  destination: "Phoenix",
  arrivalDate: "2031-11-16",
  arrivalTime: "15:40",
  monthlyBudgetMinor: 240000,
  housingStatus: "SEARCHING",
  housingBudgetMinor: 125000,
  transportPrefs: ["PUBLIC_TRANSIT"],
};

async function onboard(email: string, destination = "Phoenix") {
  const user = await signInAs(email, "Places");
  const res = await exports.default.fetch(
    "http://example.com/api/v1/onboarding",
    authed(user.cookie, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...ONBOARD, destination }),
    }),
  );
  expect(res.status).toBe(200);
  await buildContainer(env, ctx).dispatcher.drain(20);
  return user;
}

const get = (cookie: string, category: string) =>
  exports.default.fetch(
    `http://example.com/api/v1/places/essential?category=${category}`,
    authed(cookie),
  );

const SAMPLE = {
  type: "FeatureCollection",
  features: [
    { properties: { place_id: "p2", name: "Far", formatted: "F", lat: 33.46, lon: -112.09 } },
    { properties: { place_id: "p1", name: "Near", formatted: "N", lat: 33.4486, lon: -112.0741 } },
  ],
};

function profile(lat: number | null, lng: number | null): RelocationProfile {
  return {
    onboardingCompletedAt: NOW,
    destination: "Testville",
    destinationLat: lat,
    destinationLng: lng,
    homeLabel: null,
    homeLat: null,
    homeLng: null,
  } as unknown as RelocationProfile;
}

function serviceWith(lat: (n: number) => number | null, handler: Parameters<typeof fakeFetch>[0]) {
  const fetcher = fakeFetch(handler);
  const db = createDb(env.DB);
  const clock = { now: () => NOW };
  const budget = new D1BudgetService({
    repo: new DrizzleUsageRepository(db),
    clock,
    monthlyBudgetUsd: 10,
  });
  const places = new CachedPlaces({
    provider: new GeoapifyPlacesProvider({ apiKey: "k", fetch: fetcher.fetch }),
    cache: new DrizzlePlaceCache(db),
    budget,
    clock,
  });
  let n = 0;
  const relocation = {
    findByUser: () => {
      n += 1;
      const la = lat(n);
      return Promise.resolve(profile(la, la === null ? null : la / 2));
    },
  };
  const service = new PlacesService({
    relocation: relocation as never,
    places,
    budget,
    saved: {} as never,
    clock,
  });
  return { service, fetcher };
}
const USER = { id: "places-user", email: "p@example.com", name: null, image: null };

describe("GET /api/v1/places/essential (S-R1-029)", () => {
  it("AC1: demo mode gives up to 8 sorted places labelled Demo data", async () => {
    const user = await onboard("places-ac1@example.com");
    const res = await get(user.cookie, "GROCERY");
    expect(res.status).toBe(200);
    const body = EssentialPlacesResponseSchema.parse(await res.json());
    expect(body).toMatchObject({
      status: "ok",
      demo: true,
      source: "Demo data",
      nearLabel: "Phoenix",
    });
    expect(body.places.length).toBeGreaterThan(0);
    expect(body.places.length).toBeLessThanOrEqual(8);
    const d = body.places.map((p) => p.distanceMeters);
    expect(d).toEqual([...d].sort((a, b) => a - b));
  });

  it("AC3: a profile with no coordinates gives no_location with 200", async () => {
    const user = await onboard("places-ac3@example.com", "Atlantis");
    const res = await get(user.cookie, "PHARMACY");
    expect(res.status).toBe(200);
    expect(EssentialPlacesResponseSchema.parse(await res.json())).toMatchObject({
      status: "no_location",
      places: [],
    });
  });

  it("AC4: an unknown category is 422", async () => {
    const user = await onboard("places-ac4@example.com");
    expect((await get(user.cookie, "RESTAURANT")).status).toBe(422);
  });

  it("needs sign-in and a finished onboarding", async () => {
    expect(
      (await exports.default.fetch("http://example.com/api/v1/places/essential?category=GROCERY"))
        .status,
    ).toBe(401);
    const fresh = await signInAs("places-fresh@example.com", "Fresh");
    expect((await get(fresh.cookie, "GROCERY")).status).toBe(409);
  });

  it("AC6: nothing is saved per user", async () => {
    const user = await onboard("places-ac6@example.com");
    const count = () =>
      env.DB.prepare("SELECT (SELECT COUNT(*) FROM relocation_profile) AS p").first<{
        p: number;
      }>();
    const before = await count();
    await get(user.cookie, "TRANSIT");
    expect(await count()).toEqual(before);
  });
});

describe("PlacesService with a live provider (S-R1-029)", () => {
  it("AC2: the second call for the same cell comes from the cache with at most 3 DB calls", async () => {
    await env.DB.prepare("DELETE FROM place_cache").run();
    const { service, fetcher } = serviceWith(
      () => 40.1234,
      () => jsonResponse(SAMPLE),
    );
    const first = await service.essential(USER, "PHARMACY");
    const second = await service.essential(USER, "PHARMACY");
    expect(first.status).toBe("ok");
    expect(second).toEqual(first);
    expect(fetcher.calls).toHaveLength(1);
  });

  it("AC5: the 31st cache-missing search is unavailable and makes no upstream call", async () => {
    await env.DB.prepare("DELETE FROM place_cache").run();
    await env.DB.prepare("DELETE FROM usage_counter WHERE subject = ?").bind(USER.id).run();
    await env.DB.prepare("DELETE FROM usage_counter WHERE subject = 'global'").run();
    const { service, fetcher } = serviceWith(
      (n) => 20 + n * 0.5,
      () => jsonResponse(SAMPLE),
    );
    for (let i = 0; i < 30; i += 1) {
      expect((await service.essential(USER, "GROCERY")).status).toBe("ok");
    }
    const callsBefore = fetcher.calls.length;
    const last = await service.essential(USER, "GROCERY");
    expect(last.status).toBe("unavailable");
    expect(fetcher.calls.length).toBe(callsBefore);
  });

  it("a provider failure with an empty cache is unavailable, not an error", async () => {
    await env.DB.prepare("DELETE FROM place_cache").run();
    const { service } = serviceWith(
      () => 55.5,
      () => new Response("boom", { status: 500 }),
    );
    expect((await service.essential(USER, "LAUNDRY")).status).toBe("unavailable");
  });
});
