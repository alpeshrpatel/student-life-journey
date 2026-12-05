import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { buildContainer } from "../src/composition/container.js";
import { createDb } from "../src/infra/db/client.js";
import { DrizzleGeocodeCache } from "../src/infra/db/repositories/geocode-cache-repository.js";
import { DrizzleUsageRepository } from "../src/infra/db/repositories/usage-repository.js";
import { DemoGeocoder } from "../src/infra/geo/demo-providers.js";
import { GeoapifyGeocoder } from "../src/infra/geo/geoapify-geocoder.js";
import { GeoService, geocodeKey } from "../src/modules/places/geo-service.js";
import { D1BudgetService } from "../src/modules/usage/budget-service.js";
import { UpstreamUnavailableError } from "../src/shared/errors.js";
import { createLogger } from "../src/shared/logger.js";
import { authed, signInAs } from "./helpers/auth.js";
import { LEGAL_BODY } from "./helpers/db.js";
import { fakeFetch, jsonResponse } from "./helpers/fakes.js";

const KEY = "geo-secret-key-123";
const NOW = Date.parse("2030-03-01T10:00:00Z");
const DAY = 24 * 60 * 60 * 1000;
const PHOENIX = {
  results: [
    {
      lat: 33.4484,
      lon: -112.074,
      formatted: "Phoenix, Arizona, United States",
      country_code: "us",
      timezone: { name: "America/Phoenix" },
    },
  ],
};

function setup(handler: Parameters<typeof fakeFetch>[0], logs: string[] = []) {
  const fetcher = fakeFetch(handler);
  const db = createDb(env.DB);
  const clock = { now: () => NOW };
  const budget = new D1BudgetService({
    repo: new DrizzleUsageRepository(db),
    clock,
    monthlyBudgetUsd: 10,
  });
  const service = new GeoService({
    geocoder: new GeoapifyGeocoder({ apiKey: KEY, fetch: fetcher.fetch }),
    cache: new DrizzleGeocodeCache(db),
    budget,
    clock,
    logger: createLogger((l) => logs.push(l), "debug"),
  });
  return { fetcher, service, cache: new DrizzleGeocodeCache(db), budget };
}
async function clearGeo(): Promise<void> {
  await env.DB.prepare("DELETE FROM geocode_cache").run();
  await env.DB.prepare(
    "DELETE FROM usage_counter WHERE subject = 'global' AND key = 'geo_credits'",
  ).run();
}

describe("GeoService (S-R1-027)", () => {
  it("AC1: Phoenix twice calls the upstream once and returns equal results", async () => {
    await clearGeo();
    const { fetcher, service } = setup(() => jsonResponse(PHOENIX));
    const a = await service.geocode("Phoenix");
    const b = await service.geocode("  phoenix ");
    expect(fetcher.calls).toHaveLength(1);
    expect(a).toEqual(b);
    expect(a).toEqual({
      lat: 33.4484,
      lng: -112.074,
      label: "Phoenix, Arizona, United States",
      countryCode: "US",
      timeZone: "America/Phoenix",
    });
    const url = new URL(fetcher.calls[0]?.url ?? "");
    expect(url.pathname).toBe("/v1/geocode/search");
    expect(url.searchParams.get("limit")).toBe("1");
  });

  it("AC3: with the global credit counter at 2,800 no upstream call is made", async () => {
    await clearGeo();
    await env.DB.prepare(
      "INSERT INTO usage_counter (subject, period, key, value) VALUES ('global', '2030-03-01', 'geo_credits', 2800)",
    ).run();
    const logs: string[] = [];
    const { fetcher, service } = setup(() => jsonResponse(PHOENIX), logs);
    expect(await service.geocode("Berlin")).toBeNull();
    expect(fetcher.calls).toHaveLength(0);
    expect(logs.join()).toContain("geo_credits_exhausted");
    await clearGeo();
  });

  it("AC4: an upstream timeout or error throws UpstreamUnavailableError and caches nothing", async () => {
    await clearGeo();
    for (const handler of [
      () => new Error("timeout"),
      () => jsonResponse({}, 500),
      () => jsonResponse({ results: "nope" }),
    ]) {
      const { service, cache } = setup(handler);
      await expect(service.geocode("Oslo")).rejects.toBeInstanceOf(UpstreamUnavailableError);
      expect(await cache.get(geocodeKey("Oslo"), NOW)).toBeNull();
    }
  });

  it("AC5: no log line and no error message contains the API key", async () => {
    await clearGeo();
    const logs: string[] = [];
    const { service } = setup(() => jsonResponse({}, 500), logs);
    const err = await service.geocode("Lima").catch((e: unknown) => e);
    expect(String((err as Error).message)).not.toContain(KEY);
    expect(logs.join("\n")).not.toContain(KEY);
  });

  it("not-found is cached for 7 days, a found place for 180", async () => {
    await clearGeo();
    const { fetcher, service } = setup((u) =>
      jsonResponse(u.searchParams.get("text") === "Phoenix" ? PHOENIX : { results: [] }),
    );
    expect(await service.geocode("Nowhereville")).toBeNull();
    expect(await service.geocode("nowhereville")).toBeNull();
    expect(fetcher.calls).toHaveLength(1);
    await service.geocode("Phoenix");
    const rows = await env.DB.prepare(
      "SELECT key, fetched_at, expires_at FROM geocode_cache ORDER BY key",
    ).all<{ key: string; fetched_at: number; expires_at: number }>();
    const ttl = Object.fromEntries(
      rows.results.map((r) => [r.key, (r.expires_at - r.fetched_at) / DAY]),
    );
    expect(ttl["geocode:v1:nowhereville"]).toBe(7);
    expect(ttl["geocode:v1:phoenix"]).toBe(180);
  });

  it("an expired entry is fetched again; punctuation alone makes no call", async () => {
    await clearGeo();
    const cache = new DrizzleGeocodeCache(createDb(env.DB));
    await cache.put(geocodeKey("Phoenix"), { none: true }, NOW - 8 * DAY, 7 * DAY);
    const { fetcher, service } = setup(() => jsonResponse(PHOENIX));
    expect(await service.geocode("Phoenix")).not.toBeNull();
    expect(await service.geocode("?!...")).toBeNull();
    expect(fetcher.calls).toHaveLength(1);
  });

  it("the demo geocoder knows its twelve cities and nothing else", async () => {
    const demo = new DemoGeocoder();
    for (const city of [
      "Phoenix",
      "Chicago",
      "New York",
      "London",
      "Toronto",
      "Berlin",
      "Sydney",
      "Singapore",
      "Madrid",
      "Mexico City",
      "Bengaluru",
      "Shanghai",
    ]) {
      expect(await demo.geocode(city), city).not.toBeNull();
    }
    expect((await demo.geocode("Phoenix, USA"))?.timeZone).toBe("America/Phoenix");
    expect(await demo.geocode("Atlantis")).toBeNull();
  });
});

const ctx = { waitUntil: () => undefined, passThroughOnException: () => undefined } as never;

describe("profile changed handler (S-R1-027)", () => {
  it("AC2: onboarding with Phoenix and the demo geocoder stores the time zone and country after the outbox drains", async () => {
    const user = await signInAs("geo-handler@example.com", "Geo");
    const res = await exports.default.fetch(
      "http://example.com/api/v1/onboarding",
      authed(user.cookie, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...LEGAL_BODY,
          origin: "Chicago",
          destination: "Phoenix",
          arrivalDate: "2031-11-16",
          arrivalTime: "15:40",
          monthlyBudgetMinor: 240000,
          housingStatus: "SEARCHING",
          housingBudgetMinor: 125000,
          transportPrefs: ["PUBLIC_TRANSIT"],
        }),
      }),
    );
    expect(res.status).toBe(200);
    const container = buildContainer(env, ctx);
    await container.dispatcher.drain(20);
    const row = await env.DB.prepare(
      "SELECT r.destination_tz AS tz, r.destination_country_code AS cc, r.destination_lat AS lat FROM relocation_profile r JOIN user u ON u.id = r.user_id WHERE u.email = ?",
    )
      .bind("geo-handler@example.com")
      .first<{ tz: string; cc: string; lat: number }>();
    expect(row).toMatchObject({ tz: "America/Phoenix", cc: "US" });
    expect(row?.lat).toBeCloseTo(33.4484);
  });

  it("is a no-op when coordinates already exist, and a city the demo does not know changes nothing", async () => {
    const user = await signInAs("geo-noop@example.com", "Geo");
    await exports.default.fetch(
      "http://example.com/api/v1/onboarding",
      authed(user.cookie, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...LEGAL_BODY,
          origin: "Chicago",
          destination: "Atlantis",
          arrivalDate: "2031-11-16",
          arrivalTime: "15:40",
          monthlyBudgetMinor: 240000,
          housingStatus: "SEARCHING",
          housingBudgetMinor: 125000,
          transportPrefs: ["PUBLIC_TRANSIT"],
        }),
      }),
    );
    const container = buildContainer(env, ctx);
    await container.dispatcher.drain(20);
    const row = await env.DB.prepare(
      "SELECT r.destination_lat AS lat, r.destination_tz AS tz FROM relocation_profile r JOIN user u ON u.id = r.user_id WHERE u.email = ?",
    )
      .bind("geo-noop@example.com")
      .first<{ lat: number | null; tz: string | null }>();
    expect(row).toEqual({ lat: null, tz: null });
  });
});
