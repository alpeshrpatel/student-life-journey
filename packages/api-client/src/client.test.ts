import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { createApiClient } from "./client.js";
import { ApiClientError } from "./errors.js";

const health = { status: "ok", version: "0.1.0", time: "2026-11-14T09:30:00.000Z" };

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function clientWith(
  fetchImpl: typeof fetch,
  extra: Partial<Parameters<typeof createApiClient>[0]> = {},
) {
  return createApiClient({
    baseUrl: "https://api.test",
    clientVersion: "1.2.3",
    fetch: fetchImpl,
    ...extra,
  });
}

function lastCall(spy: ReturnType<typeof vi.fn>) {
  const [url, init] = spy.mock.calls.at(-1) as [string, RequestInit];
  return { url, init, headers: init.headers as Record<string, string> };
}

describe("createApiClient", () => {
  it("AC1: health() resolves with the parsed body and sends X-Client-Version", async () => {
    const spy = vi.fn(() => Promise.resolve(jsonResponse(health)));
    const result = await clientWith(spy).health();
    expect(result).toEqual(health);
    const { url, init, headers } = lastCall(spy);
    expect(url).toBe("https://api.test/api/v1/health");
    expect(init.method).toBe("GET");
    expect(init.credentials).toBe("include");
    expect(headers["X-Client-Version"]).toBe("1.2.3");
    expect(headers.Accept).toBe("application/json");
  });

  it("config() parses the config contract", async () => {
    const body = {
      flags: { aiEnabled: true },
      minClientVersion: "0.0.0",
      legal: { privacyVersion: "p", termsVersion: "t" },
      signIn: { google: false },
    };
    const fetchImpl = (() => Promise.resolve(jsonResponse(body))) as typeof fetch;
    await expect(clientWith(fetchImpl).config()).resolves.toEqual(body);
  });

  it("me() calls GET /api/v1/me and parses the me contract", async () => {
    const body = {
      user: { id: "u_1", email: "alex@example.com", name: "Alex Rivera", image: null },
      onboarded: false,
      profile: {
        displayName: null,
        locale: "en",
        currency: "USD",
        units: "metric",
        analyticsConsent: "unset",
        contactEmail: null,
      },
      legal: { ageConfirmed: false, needsAcceptance: true },
    };
    let url = "";
    const fetchImpl = ((input: RequestInfo | URL) => {
      url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      return Promise.resolve(jsonResponse(body));
    }) as typeof fetch;
    await expect(clientWith(fetchImpl).me()).resolves.toEqual(body);
    expect(url).toBe("https://api.test/api/v1/me");
  });

  it("updateMe() PATCHes the JSON body and parses the me contract", async () => {
    const body = {
      user: { id: "u_1", email: "alex@example.com", name: "Alex Rivera", image: null },
      onboarded: true,
      profile: {
        displayName: null,
        locale: "en",
        currency: "EUR",
        units: "metric",
        analyticsConsent: "unset",
        contactEmail: null,
      },
      legal: { ageConfirmed: false, needsAcceptance: true },
    };
    const calls: { url: string; method: string | undefined; body: unknown }[] = [];
    const fetchImpl = ((input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({
        url: typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
        method: init?.method,
        body: init?.body,
      });
      return Promise.resolve(jsonResponse(body));
    }) as typeof fetch;
    await expect(clientWith(fetchImpl).updateMe({ currency: "EUR" })).resolves.toEqual(body);
    expect(calls).toEqual([
      { url: "https://api.test/api/v1/me", method: "PATCH", body: '{"currency":"EUR"}' },
    ]);
  });

  it("housing option methods use the /housing/options routes", async () => {
    const inputs = {
      currency: "USD",
      rent: 1,
      utilities: 0,
      internet: 0,
      transportation: 0,
      laundry: 0,
      recurringFees: 0,
      deposit: 0,
      applicationFee: 0,
      connectivitySetup: 0,
      furnitureSetup: 0,
      initialGroceries: 0,
      transportationSetup: 0,
    };
    const calls: { url: string; method: string | undefined }[] = [];
    const fetchImpl = ((input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({
        url: typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
        method: init?.method,
      });
      return Promise.resolve(
        init?.method === "DELETE"
          ? new Response(null, { status: 204 })
          : jsonResponse({ options: [], housingBudgetMinor: null }),
      );
    }) as typeof fetch;
    const client = clientWith(fetchImpl);
    await expect(client.listHousingOptions()).resolves.toEqual({
      options: [],
      housingBudgetMinor: null,
    });
    await expect(client.archiveHousingOption("a b")).resolves.toBeUndefined();
    await expect(client.saveHousingOption({ label: "x", inputs })).rejects.toThrow();
    expect(calls.map((c) => `${c.method} ${c.url}`)).toEqual([
      "GET https://api.test/api/v1/housing/options",
      "DELETE https://api.test/api/v1/housing/options/a%20b",
      "POST https://api.test/api/v1/housing/options",
    ]);
  });

  it("completeOnboarding() PUTs the JSON body and getRelocation() GETs the profile", async () => {
    const relocation = {
      origin: "Chicago",
      destination: "Phoenix",
      arrivalDate: "2026-11-16",
      arrivalTime: "15:40",
      monthlyBudgetMinor: 240000,
      housingStatus: "SEARCHING",
      housingBudgetMinor: 125000,
      transportPrefs: ["PUBLIC_TRANSIT"],
      homeLabel: null,
      intake: null,
      currency: "USD",
      onboardingCompletedAt: "2026-11-30T19:00:00.000Z",
    };
    const calls: { url: string; method: string | undefined; body: unknown }[] = [];
    const fetchImpl = ((input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({
        url: typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
        method: init?.method,
        body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined,
      });
      return Promise.resolve(jsonResponse(relocation));
    }) as typeof fetch;
    const client = clientWith(fetchImpl);
    const input = {
      origin: "Chicago",
      destination: "Phoenix",
      arrivalDate: "2026-11-16",
      monthlyBudgetMinor: 240000,
      housingStatus: "SEARCHING" as const,
      housingBudgetMinor: 125000,
    };
    await expect(client.completeOnboarding(input)).resolves.toEqual(relocation);
    await expect(client.getRelocation()).resolves.toEqual(relocation);
    expect(calls).toEqual([
      { url: "https://api.test/api/v1/onboarding", method: "PUT", body: input },
      { url: "https://api.test/api/v1/relocation", method: "GET", body: undefined },
    ]);
  });

  it("dashboard() parses the dashboard contract", async () => {
    const body = {
      greetingName: "Alex",
      origin: "Chicago",
      destination: "Phoenix",
      arrivalDate: "2026-11-16",
      arrivalTime: null,
      daysUntilArrival: 12,
      housingStatus: "SECURED",
      housingBudgetMinor: null,
      currency: "USD",
      topPriorities: [],
      journeyPhase: "PRE_ARRIVAL",
      lateArrival: false,
      openTaskCount: 0,
      doneTaskCount: 0,
      nextAction: null,
      readiness: null,
    };
    const fetchImpl = (() => Promise.resolve(jsonResponse(body))) as typeof fetch;
    await expect(clientWith(fetchImpl).dashboard()).resolves.toEqual(body);
  });

  it("exportMyData() posts to the export route and parses the file", async () => {
    const body = {
      exportVersion: 1,
      generatedAt: "2026-12-06T10:00:00.000Z",
      account: { createdAt: null, isGuest: true, email: null },
      profile: null,
      relocation: null,
      plans: [],
      pastPlans: [],
      tasks: [],
      housingOptions: [],
      savedPlaces: [],
      conversation: null,
      messages: [],
      feedback: [],
      notifications: [],
      notes: [],
    };
    const calls: { url: string; method: string | undefined }[] = [];
    const fetchImpl = ((url: string, init?: RequestInit) => {
      calls.push({ url, method: init?.method });
      return Promise.resolve(jsonResponse(body));
    }) as typeof fetch;
    await expect(clientWith(fetchImpl).exportMyData()).resolves.toEqual(body);
    expect(calls).toEqual([{ url: "https://api.test/api/v1/me/export", method: "POST" }]);
  });

  it("sendFeedback() posts the message with the idempotency key", async () => {
    const seen: { url: string; key: string | undefined; body: unknown }[] = [];
    const fetchImpl = ((url: string, init?: RequestInit) => {
      seen.push({
        url,
        key: (init?.headers as Record<string, string>)["Idempotency-Key"],
        body: JSON.parse(init?.body as string),
      });
      return Promise.resolve(jsonResponse({ id: "f1" }, 201));
    }) as typeof fetch;
    const out = await clientWith(fetchImpl).sendFeedback(
      { kind: "idea", message: "More cities" },
      { idempotencyKey: "feedback-key-0001" },
    );
    expect(out).toEqual({ id: "f1" });
    expect(seen).toEqual([
      {
        url: "https://api.test/api/v1/feedback",
        key: "feedback-key-0001",
        body: { kind: "idea", message: "More cities" },
      },
    ]);
  });

  it("deleteMyAccount() sends the confirmation word", async () => {
    let sent: unknown;
    const fetchImpl = ((_url: string, init?: RequestInit) => {
      sent = JSON.parse(init?.body as string);
      return Promise.resolve(new Response(null, { status: 204 }));
    }) as typeof fetch;
    await expect(clientWith(fetchImpl).deleteMyAccount()).resolves.toBeUndefined();
    expect(sent).toEqual({ confirm: "DELETE" });
  });

  it("essentialPlaces() sends the category and parses the response", async () => {
    const body = {
      category: "GROCERY",
      status: "no_location",
      places: [],
      nearLabel: "Phoenix",
      source: null,
      demo: false,
      fetchedAt: null,
    };
    let url = "";
    const fetchImpl = ((u: string) => {
      url = u;
      return Promise.resolve(jsonResponse(body));
    }) as unknown as typeof fetch;
    await expect(clientWith(fetchImpl).essentialPlaces("GROCERY")).resolves.toEqual(body);
    expect(url).toBe("https://api.test/api/v1/places/essential?category=GROCERY");
  });

  it("saved places: list, save and remove use the right verbs and paths", async () => {
    const saved = {
      id: "sp1",
      provider: "demo",
      externalId: "x",
      name: "Corner Market",
      category: "GROCERY",
      address: "1 Way",
      lat: 1,
      lng: 2,
      savedAt: "2030-01-01T00:00:00.000Z",
    };
    const seen: string[] = [];
    const fetchImpl = ((u: string, init?: RequestInit) => {
      seen.push(`${init?.method ?? "GET"} ${u}`);
      if (init?.method === "DELETE") return Promise.resolve(new Response(null, { status: 204 }));
      return Promise.resolve(jsonResponse(init?.method === "POST" ? saved : { places: [saved] }));
    }) as unknown as typeof fetch;
    const client = clientWith(fetchImpl);
    await expect(client.listSavedPlaces()).resolves.toEqual({ places: [saved] });
    const input = {
      provider: "demo",
      externalId: "x",
      name: "Corner Market",
      category: "GROCERY" as const,
      address: "1 Way",
      lat: 1,
      lng: 2,
    };
    await expect(client.savePlace(input)).resolves.toEqual(saved);
    await client.removeSavedPlace("sp1");
    expect(seen).toEqual([
      "GET https://api.test/api/v1/places/saved",
      "POST https://api.test/api/v1/places/saved",
      "DELETE https://api.test/api/v1/places/saved/sp1",
    ]);
  });

  it("autocompleteCity() encodes the query and parses suggestions", async () => {
    const body = { suggestions: [{ label: "Phoenix, Arizona, United States", countryCode: "US" }] };
    let url = "";
    const fetchImpl = ((u: string) => {
      url = u;
      return Promise.resolve(jsonResponse(body));
    }) as unknown as typeof fetch;
    await expect(clientWith(fetchImpl).autocompleteCity("São P")).resolves.toEqual(body);
    expect(url).toBe("https://api.test/api/v1/geo/autocomplete?q=S%C3%A3o%20P");
  });

  it("AC2: a 404 envelope becomes an ApiClientError with the code and requestId", async () => {
    const envelope = { error: { code: "NOT_FOUND", message: "Task not found", requestId: "b0c1" } };
    const fetchImpl = (() => Promise.resolve(jsonResponse(envelope, 404))) as typeof fetch;
    const error = await clientWith(fetchImpl)
      .health()
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiClientError);
    expect(error).toMatchObject({
      status: 404,
      code: "NOT_FOUND",
      message: "Task not found",
      requestId: "b0c1",
    });
  });

  it("keeps the details of a validation error", async () => {
    const envelope = {
      error: {
        code: "VALIDATION_FAILED",
        message: "Request is invalid",
        details: { issues: [] },
        requestId: "r",
      },
    };
    const fetchImpl = (() => Promise.resolve(jsonResponse(envelope, 422))) as typeof fetch;
    const error = (await clientWith(fetchImpl)
      .health()
      .catch((e: unknown) => e)) as ApiClientError;
    expect(error.details).toEqual({ issues: [] });
  });

  it("an unreadable error body is INVALID_RESPONSE with the HTTP status", async () => {
    const fetchImpl = (() =>
      Promise.resolve(new Response("<html>bad gateway</html>", { status: 502 }))) as typeof fetch;
    const error = await clientWith(fetchImpl)
      .health()
      .catch((e: unknown) => e);
    expect(error).toMatchObject({ status: 502, code: "INVALID_RESPONSE" });
  });

  it("AC3: a thrown fetch becomes NETWORK with status 0", async () => {
    const fetchImpl = (() => Promise.reject(new TypeError("Failed to fetch"))) as typeof fetch;
    const error = await clientWith(fetchImpl)
      .health()
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiClientError);
    expect(error).toMatchObject({ status: 0, code: "NETWORK" });
  });

  it("AC4: a 200 body that does not match the schema is INVALID_RESPONSE", async () => {
    const fetchImpl = (() => Promise.resolve(jsonResponse({ status: "down" }))) as typeof fetch;
    const error = await clientWith(fetchImpl)
      .health()
      .catch((e: unknown) => e);
    expect(error).toMatchObject({ status: 200, code: "INVALID_RESPONSE" });
  });

  it("sends the Idempotency-Key and a JSON body when given", async () => {
    const spy = vi.fn(() => Promise.resolve(jsonResponse({ ok: true })));
    await clientWith(spy as unknown as typeof fetch).request(
      "POST",
      "/api/v1/things",
      z.object({ ok: z.boolean() }),
      {
        body: { a: 1 },
        idempotencyKey: "key-1",
      },
    );
    const { init, headers } = lastCall(spy);
    expect(headers["Idempotency-Key"]).toBe("key-1");
    expect(headers["Content-Type"]).toBe("application/json");
    expect(init.body).toBe('{"a":1}');
  });

  it("does not send an Idempotency-Key or body by default", async () => {
    const spy = vi.fn(() => Promise.resolve(jsonResponse(health)));
    await clientWith(spy).health();
    const { init, headers } = lastCall(spy);
    expect(headers).not.toHaveProperty("Idempotency-Key");
    expect(init.body).toBeUndefined();
  });

  it("merges auth headers from a sync or async provider", async () => {
    const spy = vi.fn(() => Promise.resolve(jsonResponse(health)));
    await clientWith(spy, {
      getAuthHeaders: () => Promise.resolve({ Authorization: "Bearer t" }),
    }).health();
    expect(lastCall(spy).headers.Authorization).toBe("Bearer t");
  });

  it("returns undefined for a 204 when the schema is z.void()", async () => {
    const fetchImpl = (() => Promise.resolve(new Response(null, { status: 204 }))) as typeof fetch;
    await expect(
      clientWith(fetchImpl).request("DELETE", "/api/v1/things/1", z.void()),
    ).resolves.toBeUndefined();
  });

  it("passes the abort signal to fetch", async () => {
    const spy = vi.fn(() => Promise.resolve(jsonResponse(health)));
    const controller = new AbortController();
    await clientWith(spy as unknown as typeof fetch).request("GET", "/x", z.unknown(), {
      signal: controller.signal,
    });
    expect(lastCall(spy).init.signal).toBe(controller.signal);
  });
});
