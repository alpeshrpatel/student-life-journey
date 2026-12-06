import { MeResponseSchema, RelocationResponseSchema } from "@slj/contracts";
import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { authed, signInAs } from "./helpers/auth.js";
import { expectDbCalls, LEGAL_BODY } from "./helpers/db.js";

const EXAMPLE = {
  origin: "Chicago",
  destination: "Phoenix",
  arrivalDate: "2026-11-16",
  arrivalTime: "15:40",
  monthlyBudgetMinor: 240000,
  housingStatus: "SEARCHING",
  housingBudgetMinor: 125000,
  transportPrefs: ["PUBLIC_TRANSIT", "RIDESHARE"],
};

const call = (path: string, init?: RequestInit) =>
  exports.default.fetch(`http://example.com${path}`, init);

const put = (cookie: string, body: unknown) =>
  call(
    "/api/v1/onboarding",
    authed(cookie, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...LEGAL_BODY, ...(body as object) }),
    }),
  );

describe("PUT /api/v1/onboarding", () => {
  it("AC1: saves the example body and /me turns onboarded", async () => {
    const { cookie } = await signInAs("onb-ac1@example.com");
    const before = MeResponseSchema.parse(await (await call("/api/v1/me", authed(cookie))).json());
    expect(before.onboarded).toBe(false);

    const res = await put(cookie, EXAMPLE);
    expect(res.status).toBe(200);
    const body = RelocationResponseSchema.parse(await res.json());
    expect(body).toMatchObject({
      origin: "Chicago",
      destination: "Phoenix",
      arrivalTime: "15:40",
      housingBudgetMinor: 125000,
      currency: "USD",
      homeLabel: null,
    });
    expect(body.onboardingCompletedAt).not.toBeNull();

    const after = MeResponseSchema.parse(await (await call("/api/v1/me", authed(cookie))).json());
    expect(after.onboarded).toBe(true);
  });

  it("AC2: SECURED housing stores no housing budget", async () => {
    const { cookie, userId } = await signInAs("onb-ac2@example.com");
    const res = await put(cookie, { ...EXAMPLE, housingStatus: "SECURED" });
    expect(res.status).toBe(200);
    const row = await env.DB.prepare(
      "SELECT housing_budget_minor FROM relocation_profile WHERE user_id = ?",
    )
      .bind(userId)
      .first<{ housing_budget_minor: number | null }>();
    expect(row?.housing_budget_minor).toBeNull();
  });

  // Start flow (2026-12-05): the housing budget is asked on the Housing screen, not at onboarding.
  it("SEARCHING without a housing budget is accepted and saves the five answers", async () => {
    const { cookie } = await signInAs("onb-ac3@example.com");
    const intake = {
      purpose: "STUDY",
      work: "STUDENT",
      companions: "SOLO",
      takeoff: "3_6_MONTHS",
      fund: "NOT_SURE",
      arrivalEstimated: true,
    };
    const res = await put(cookie, {
      ...EXAMPLE,
      monthlyBudgetMinor: null,
      housingBudgetMinor: null,
      intake,
    });
    expect(res.status).toBe(200);
    const body: { housingBudgetMinor: number | null; intake: unknown } = await res.json();
    expect(body.housingBudgetMinor).toBeNull();
    expect(body.intake).toEqual(intake);
  });

  it("rejects an answer that is not one of the options", async () => {
    const { cookie } = await signInAs("onb-intake-bad@example.com");
    const res = await put(cookie, {
      ...EXAMPLE,
      intake: {
        purpose: "VISA",
        work: "STUDENT",
        companions: "SOLO",
        takeoff: "3_6_MONTHS",
        fund: "NOT_SURE",
        arrivalEstimated: true,
      },
    });
    expect(res.status).toBe(422);
  });

  it("rejects whitespace-only cities", async () => {
    const { cookie } = await signInAs("onb-blank@example.com");
    const res = await put(cookie, { ...EXAMPLE, destination: "   " });
    expect(res.status).toBe(422);
  });

  it("accepts an arrival date in the past and removes duplicate transport preferences", async () => {
    const { cookie } = await signInAs("onb-past@example.com");
    const res = await put(cookie, {
      ...EXAMPLE,
      arrivalDate: "2020-01-01",
      transportPrefs: ["WALKING", "WALKING", "BIKE"],
    });
    expect(res.status).toBe(200);
    const body = RelocationResponseSchema.parse(await res.json());
    expect(body.transportPrefs).toEqual(["WALKING", "BIKE"]);
  });

  it("AC4: no session is 401", async () => {
    const res = await call("/api/v1/onboarding", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...LEGAL_BODY, ...EXAMPLE }),
    });
    expect(res.status).toBe(401);
  });

  it("second PUT updates, does not duplicate", async () => {
    const { cookie, userId } = await signInAs("onb-twice@example.com");
    expect((await put(cookie, EXAMPLE)).status).toBe(200);
    const res = await put(cookie, { ...EXAMPLE, destination: "Tempe" });
    expect(res.status).toBe(200);
    expect(RelocationResponseSchema.parse(await res.json()).destination).toBe("Tempe");
    const { results } = await env.DB.prepare(
      "SELECT user_id FROM relocation_profile WHERE user_id = ?",
    )
      .bind(userId)
      .all();
    expect(results).toHaveLength(1);
  });

  it("AC5: PUT uses at most 3 database calls", async () => {
    const { cookie } = await signInAs("onb-ac5@example.com");
    const res = await put(cookie, EXAMPLE);
    expect(res.status).toBe(200);
    expectDbCalls(res, 3);
  });
});

describe("GET /api/v1/relocation", () => {
  it("is ONBOARDING_REQUIRED before onboarding", async () => {
    const { cookie } = await signInAs("rel-none@example.com");
    const res = await call("/api/v1/relocation", authed(cookie));
    expect(res.status).toBe(409);
    const body: { error: { code: string } } = await res.json();
    expect(body.error.code).toBe("ONBOARDING_REQUIRED");
  });

  it("AC4: user B never sees user A's profile", async () => {
    const a = await signInAs("rel-a@example.com");
    const b = await signInAs("rel-b@example.com");
    expect((await put(a.cookie, EXAMPLE)).status).toBe(200);
    const asB = await call("/api/v1/relocation", authed(b.cookie));
    expect(asB.status).toBe(409);
    expect((await put(b.cookie, { ...EXAMPLE, destination: "Denver" })).status).toBe(200);
    const bBody = RelocationResponseSchema.parse(
      await (await call("/api/v1/relocation", authed(b.cookie))).json(),
    );
    expect(bBody.destination).toBe("Denver");
    const aBody = RelocationResponseSchema.parse(
      await (await call("/api/v1/relocation", authed(a.cookie))).json(),
    );
    expect(aBody.destination).toBe("Phoenix");
  });

  it("AC5: GET and /me each use at most 3 database calls", async () => {
    const { cookie } = await signInAs("rel-ac5@example.com");
    await put(cookie, EXAMPLE);
    expectDbCalls(await call("/api/v1/relocation", authed(cookie)), 3);
    expectDbCalls(await call("/api/v1/me", authed(cookie)), 3);
  });
});
