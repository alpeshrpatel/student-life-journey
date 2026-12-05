import { AutocompleteResponseSchema } from "@slj/contracts";
import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { createDb } from "../src/infra/db/client.js";
import { DrizzleGeocodeCache } from "../src/infra/db/repositories/geocode-cache-repository.js";
import { DrizzleUsageRepository } from "../src/infra/db/repositories/usage-repository.js";
import { GeoapifyGeocoder } from "../src/infra/geo/geoapify-geocoder.js";
import { GeoService } from "../src/modules/places/geo-service.js";
import { D1BudgetService } from "../src/modules/usage/budget-service.js";
import { authed, signInAs } from "./helpers/auth.js";
import { fakeFetch, jsonResponse } from "./helpers/fakes.js";

const NOW = Date.parse("2030-03-01T10:00:00Z");
const SUGGEST = {
  results: [
    {
      lat: 33.4484,
      lon: -112.074,
      formatted: "Phoenix, Arizona, United States",
      country_code: "us",
      timezone: { name: "America/Phoenix" },
    },
    {
      lat: 33.0,
      lon: -112.0,
      formatted: "Phoenixville, Pennsylvania, United States",
      country_code: "us",
    },
  ],
};

function setup(handler: Parameters<typeof fakeFetch>[0]) {
  const fetcher = fakeFetch(handler);
  const db = createDb(env.DB);
  const clock = { now: () => NOW };
  const service = new GeoService({
    geocoder: new GeoapifyGeocoder({ apiKey: "auto-key", fetch: fetcher.fetch }),
    cache: new DrizzleGeocodeCache(db),
    budget: new D1BudgetService({
      repo: new DrizzleUsageRepository(db),
      clock,
      monthlyBudgetUsd: 10,
    }),
    clock,
  });
  return { fetcher, service };
}
async function clearGeo(): Promise<void> {
  await env.DB.prepare("DELETE FROM geocode_cache").run();
  await env.DB.prepare("DELETE FROM usage_counter WHERE key IN ('geo_credits', 'geo_calls')").run();
}

const get = (cookie: string | null, q: string) =>
  exports.default.fetch(
    `http://example.com/api/v1/geo/autocomplete?q=${encodeURIComponent(q)}`,
    cookie === null ? undefined : authed(cookie),
  );

describe("GET /api/v1/geo/autocomplete (S-R1-031)", () => {
  it("AC1: demo mode: pho gives Phoenix first with country US", async () => {
    const { cookie } = await signInAs("auto-ac1@example.com", "A");
    const res = await get(cookie, "pho");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("private, max-age=300");
    expect(AutocompleteResponseSchema.parse(await res.json()).suggestions[0]).toEqual({
      label: "Phoenix, Arizona, United States",
      countryCode: "US",
    });
  });

  it("AC5: two characters is 422 and no session is 401", async () => {
    const { cookie } = await signInAs("auto-ac5@example.com", "A");
    expect((await get(cookie, "ab")).status).toBe(422);
    expect((await get(null, "phoenix")).status).toBe(401);
  });
});

describe("GeoService.autocomplete with a live provider (S-R1-031)", () => {
  it("AC2: the same query twice makes one upstream call", async () => {
    await clearGeo();
    const { fetcher, service } = setup(() => jsonResponse(SUGGEST));
    const a = await service.autocomplete("u1", "Phoe");
    const b = await service.autocomplete("u1", "  phoe ");
    expect(a).toHaveLength(2);
    expect(b).toEqual(a);
    expect(fetcher.calls).toHaveLength(1);
    expect(new URL(fetcher.calls[0]?.url ?? "").searchParams.get("type")).toBe("city");
  });

  it("AC3: geocoding a suggestion's label afterwards makes no upstream call", async () => {
    await clearGeo();
    const { fetcher, service } = setup(() => jsonResponse(SUGGEST));
    const [first] = await service.autocomplete("u1", "Phoe");
    expect(first?.label).toBe("Phoenix, Arizona, United States");
    const hit = await service.geocode(first?.label ?? "");
    expect(hit?.timeZone).toBe("America/Phoenix");
    expect(fetcher.calls).toHaveLength(1);
  });

  it("AC4: an upstream error is an empty list, not an error", async () => {
    await clearGeo();
    const { service } = setup(() => new Response("boom", { status: 500 }));
    await expect(service.autocomplete("u1", "Phoe")).resolves.toEqual([]);
  });

  it("the 61st uncached lookup in a day is an empty list with no upstream call", async () => {
    await clearGeo();
    const { fetcher, service } = setup(() => jsonResponse(SUGGEST));
    for (let i = 0; i < 60; i += 1) {
      expect(await service.autocomplete("limit-user", `city${String(i)}x`)).toHaveLength(2);
    }
    const before = fetcher.calls.length;
    expect(await service.autocomplete("limit-user", "onemore")).toEqual([]);
    expect(fetcher.calls.length).toBe(before);
  });
});
