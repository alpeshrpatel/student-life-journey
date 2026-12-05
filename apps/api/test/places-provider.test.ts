import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { createDb } from "../src/infra/db/client.js";
import { DrizzlePlaceCache } from "../src/infra/db/repositories/place-cache-repository.js";
import { DrizzleUsageRepository } from "../src/infra/db/repositories/usage-repository.js";
import { DemoPlacesProvider } from "../src/infra/geo/demo-providers.js";
import { GeoapifyPlacesProvider, GEOAPIFY_CATEGORIES } from "../src/infra/geo/geoapify-places.js";
import { CachedPlaces } from "../src/modules/places/cached-places.js";
import type { PlaceCategory } from "../src/modules/places/ports.js";
import { D1BudgetService } from "../src/modules/usage/budget-service.js";
import { UpstreamUnavailableError } from "../src/shared/errors.js";
import { fakeFetch, jsonResponse } from "./helpers/fakes.js";

const NOW = Date.parse("2030-04-01T10:00:00Z");
const DAY = 24 * 60 * 60 * 1000;

/** A response shaped like Geoapify's: two named places and one without a name. */
const SAMPLE = {
  type: "FeatureCollection",
  features: [
    {
      properties: {
        place_id: "p1",
        name: "Corner Pharmacy",
        formatted: "1 Example Way, Phoenix",
        lat: 33.451,
        lon: -112.07,
      },
    },
    {
      properties: {
        place_id: "p2",
        name: "Health Plus",
        formatted: "2 Example Way, Phoenix",
        lat: 33.455,
        lon: -112.08,
      },
    },
    {
      properties: {
        place_id: "p3",
        formatted: "3 Example Way, Phoenix",
        lat: 33.456,
        lon: -112.09,
      },
    },
  ],
};

function setup(handler: Parameters<typeof fakeFetch>[0]) {
  const fetcher = fakeFetch(handler);
  const db = createDb(env.DB);
  const clock = { now: () => NOW };
  const cache = new DrizzlePlaceCache(db);
  const places = new CachedPlaces({
    provider: new GeoapifyPlacesProvider({ apiKey: "places-key-1", fetch: fetcher.fetch }),
    cache,
    budget: new D1BudgetService({
      repo: new DrizzleUsageRepository(db),
      clock,
      monthlyBudgetUsd: 10,
    }),
    clock,
  });
  return { fetcher, places, cache };
}
async function clearPlaces(): Promise<void> {
  await env.DB.prepare("DELETE FROM place_cache").run();
  await env.DB.prepare(
    "DELETE FROM usage_counter WHERE subject = 'global' AND key = 'geo_credits'",
  ).run();
}

describe("places provider and cache (S-R1-028)", () => {
  it("AC2: two points 300 m apart in one cell make one upstream call", async () => {
    await clearPlaces();
    const { fetcher, places } = setup(() => jsonResponse(SAMPLE));
    const a = await places.search("PHARMACY", { lat: 33.4484, lng: -112.074 });
    const b = await places.search("PHARMACY", { lat: 33.4501, lng: -112.0731 });
    expect(fetcher.calls).toHaveLength(1);
    expect(a.places.map((p) => p.name)).toEqual(["Corner Pharmacy", "Health Plus"]);
    expect(b.places).toEqual(a.places);
    expect(a.sourceLabel).toBe("Geoapify · OpenStreetMap");
    const url = new URL(fetcher.calls[0]?.url ?? "");
    expect(url.searchParams.get("categories")).toBe("healthcare.pharmacy");
    // The search is around the cell centre, not the user's exact position.
    expect(url.searchParams.get("filter")).toBe("circle:-112.07,33.45,3000");
    expect(url.searchParams.get("limit")).toBe("20");
  });

  it("AC5: a feature without a name is not returned", async () => {
    await clearPlaces();
    const { places } = setup(() => jsonResponse(SAMPLE));
    const r = await places.search("PHARMACY", { lat: 33.4484, lng: -112.074 });
    expect(r.places.map((p) => p.externalId)).toEqual(["p1", "p2"]);
    expect(r.places[0]).toMatchObject({
      provider: "geoapify",
      category: "PHARMACY",
      address: "1 Example Way, Phoenix",
      lat: 33.451,
      lng: -112.07,
    });
  });

  it("AC4: an upstream 500 throws and the cache holds no entry", async () => {
    await clearPlaces();
    const { places } = setup(() => jsonResponse({}, 500));
    await expect(places.search("GROCERY", { lat: 33.4484, lng: -112.074 })).rejects.toBeInstanceOf(
      UpstreamUnavailableError,
    );
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM place_cache").first<{ n: number }>();
    expect(n?.n).toBe(0);
  });

  it("an empty result is cached for one day, a non-empty one for thirty", async () => {
    await clearPlaces();
    const empty = setup(() => jsonResponse({ features: [] }));
    await empty.places.search("LAUNDRY", { lat: 10.001, lng: 20.001 });
    const full = setup(() => jsonResponse(SAMPLE));
    await full.places.search("PHARMACY", { lat: 33.4484, lng: -112.074 });
    const rows = await env.DB.prepare(
      "SELECT category, fetched_at, expires_at FROM place_cache",
    ).all<{ category: string; fetched_at: number; expires_at: number }>();
    const days = Object.fromEntries(
      rows.results.map((r) => [r.category, (r.expires_at - r.fetched_at) / DAY]),
    );
    expect(days).toEqual({ LAUNDRY: 1, PHARMACY: 30 });
    await empty.places.search("LAUNDRY", { lat: 10.001, lng: 20.001 });
    expect(empty.fetcher.calls).toHaveLength(1);
  });

  it("the credit gate stops a live search and reports it incomplete without caching", async () => {
    await clearPlaces();
    await env.DB.prepare(
      "INSERT INTO usage_counter (subject, period, key, value) VALUES ('global', '2030-04-01', 'geo_credits', 2800)",
    ).run();
    const { fetcher, places } = setup(() => jsonResponse(SAMPLE));
    const r = await places.search("PHARMACY", { lat: 33.4484, lng: -112.074 });
    expect(r).toMatchObject({ places: [], complete: false });
    expect(fetcher.calls).toHaveLength(0);
    await clearPlaces();
  });

  it("every category maps to a documented Geoapify category list", () => {
    expect(Object.keys(GEOAPIFY_CATEGORIES).sort()).toEqual([
      "GROCERY",
      "HEALTHCARE",
      "LAUNDRY",
      "PHARMACY",
      "TRANSIT",
    ]);
  });
});

describe("DemoPlacesProvider (S-R1-028)", () => {
  it("AC3: every name starts with Demo and the label is Demo data, for every category", async () => {
    const demo = new DemoPlacesProvider();
    expect(demo.sourceLabel).toBe("Demo data");
    for (const category of [
      "GROCERY",
      "PHARMACY",
      "HEALTHCARE",
      "TRANSIT",
      "LAUNDRY",
    ] as PlaceCategory[]) {
      const found = await demo.search(category, { lat: 33.45, lng: -112.07 });
      expect(found).toHaveLength(3);
      for (const p of found) expect(p.name.startsWith("Demo")).toBe(true);
      expect(new Set(found.map((p) => p.externalId)).size).toBe(3);
    }
  });

  it("demo search through the cache layer uses no credits and fills no cache", async () => {
    await clearPlaces();
    const db = createDb(env.DB);
    const clock = { now: () => NOW };
    const places = new CachedPlaces({
      provider: new DemoPlacesProvider(),
      cache: new DrizzlePlaceCache(db),
      budget: new D1BudgetService({
        repo: new DrizzleUsageRepository(db),
        clock,
        monthlyBudgetUsd: 10,
      }),
      clock,
    });
    const r = await places.search("GROCERY", { lat: 33.4484, lng: -112.074 });
    expect(r).toMatchObject({ sourceLabel: "Demo data", complete: true });
    expect(r.places).toHaveLength(3);
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM place_cache").first<{ n: number }>();
    expect(n?.n).toBe(0);
  });
});
