import {
  DashboardResponseSchema,
  MeResponseSchema,
  RelocationResponseSchema,
} from "@slj/contracts";
import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { authed, signInAs } from "./helpers/auth.js";
import { expectDbCalls, LEGAL_BODY } from "./helpers/db.js";

const json = { "content-type": "application/json" };
const ONBOARDING = {
  origin: "Chicago",
  destination: "Phoenix",
  arrivalDate: "2099-11-16",
  arrivalTime: "15:40",
  monthlyBudgetMinor: 240000,
  housingStatus: "SEARCHING",
  housingBudgetMinor: 125000,
  transportPrefs: ["PUBLIC_TRANSIT"],
};

const call = (cookie: string, path: string, init: RequestInit = {}) =>
  exports.default.fetch(`http://example.com${path}`, authed(cookie, init));
const patchMe = (cookie: string, body: unknown) =>
  call(cookie, "/api/v1/me", { method: "PATCH", headers: json, body: JSON.stringify(body) });
const getMe = async (cookie: string) =>
  MeResponseSchema.parse(await (await call(cookie, "/api/v1/me")).json());
const profileRows = async (userId: string) =>
  (await env.DB.prepare("SELECT * FROM profile WHERE user_id = ?").bind(userId).all()).results;

describe("profile preferences (S-R1-022)", () => {
  it("AC1: a new user gets the defaults and no row is written", async () => {
    const { cookie, userId } = await signInAs("profile-ac1@example.com");
    const me = await getMe(cookie);
    expect(me.profile).toEqual({
      displayName: null,
      locale: "en",
      currency: "USD",
      units: "metric",
      analyticsConsent: "unset",
      contactEmail: null,
    });
    expect(await profileRows(userId)).toHaveLength(0);
  });

  it("saves a contact email for the plan and rejects one that is not an email", async () => {
    const { cookie } = await signInAs("profile-email@example.com");
    const bad = await patchMe(cookie, { contactEmail: "not-an-email" });
    expect(bad.status).toBe(422);
    const ok = await patchMe(cookie, { displayName: "Amar", contactEmail: "amar@example.com" });
    expect(ok.status).toBe(200);
    const me = await getMe(cookie);
    expect(me.profile).toMatchObject({ displayName: "Amar", contactEmail: "amar@example.com" });
  });

  it("AC2: a PATCH changes GET /me, /relocation and /dashboard to the new currency", async () => {
    const { cookie } = await signInAs("profile-ac2@example.com");
    const put = await call(cookie, "/api/v1/onboarding", {
      method: "PUT",
      headers: json,
      body: JSON.stringify({ ...LEGAL_BODY, ...ONBOARDING }),
    });
    expect(put.status).toBe(200);
    const res = await patchMe(cookie, { currency: "EUR", units: "imperial" });
    expect(res.status).toBe(200);
    const patched = MeResponseSchema.parse(await res.json());
    expect(patched.profile).toMatchObject({ currency: "EUR", units: "imperial", locale: "en" });
    expect((await getMe(cookie)).profile.currency).toBe("EUR");
    const relocation = RelocationResponseSchema.parse(
      await (await call(cookie, "/api/v1/relocation")).json(),
    );
    expect(relocation.currency).toBe("EUR");
    const dashboard = DashboardResponseSchema.parse(
      await (await call(cookie, "/api/v1/dashboard")).json(),
    );
    expect(dashboard.currency).toBe("EUR");
  });

  it("a second PATCH keeps earlier fields (merge, not replace)", async () => {
    const { cookie } = await signInAs("profile-merge@example.com");
    await patchMe(cookie, { currency: "GBP" });
    await patchMe(cookie, { displayName: "  Sam  ", locale: "es" });
    const me = await getMe(cookie);
    expect(me.profile).toMatchObject({ currency: "GBP", displayName: "Sam", locale: "es" });
  });

  it.each([
    [{ currency: "eur" }],
    [{ locale: "fr" }],
    [{ displayName: "   " }],
    [{ units: "cubits" }],
  ])("AC3: %j is rejected with 422 and writes nothing", async (body) => {
    const { cookie, userId } = await signInAs(
      `profile-ac3-${JSON.stringify(body).length}@example.com`,
    );
    const res = await patchMe(cookie, body);
    expect(res.status).toBe(422);
    expect(await profileRows(userId)).toHaveLength(0);
  });

  it("AC4: an empty object is 422 'Nothing to change'", async () => {
    const { cookie } = await signInAs("profile-ac4@example.com");
    const res = await patchMe(cookie, {});
    expect(res.status).toBe(422);
    expect(JSON.stringify(await res.json())).toContain("Nothing to change");
  });

  it("AC5: GET and PATCH /me use at most 3 database calls", async () => {
    const { cookie } = await signInAs("profile-ac5@example.com");
    expectDbCalls(await call(cookie, "/api/v1/me"), 3);
    expectDbCalls(await patchMe(cookie, { currency: "CAD" }), 3);
    expectDbCalls(await call(cookie, "/api/v1/me"), 3);
  });

  it("profiles are per user", async () => {
    const a = await signInAs("profile-a@example.com");
    const b = await signInAs("profile-b@example.com");
    await patchMe(a.cookie, { currency: "JPY" });
    expect((await getMe(b.cookie)).profile.currency).toBe("USD");
    expect((await getMe(a.cookie)).profile.currency).toBe("JPY");
  });

  it("signed-out PATCH is 401", async () => {
    const res = await exports.default.fetch("http://example.com/api/v1/me", {
      method: "PATCH",
      headers: json,
      body: JSON.stringify({ currency: "EUR" }),
    });
    expect(res.status).toBe(401);
  });
});
