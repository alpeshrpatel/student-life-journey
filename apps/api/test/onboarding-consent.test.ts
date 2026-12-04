import { MeResponseSchema } from "@slj/contracts";
import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { authed, signInAs } from "./helpers/auth.js";
import { LEGAL_BODY } from "./helpers/db.js";

const json = { "content-type": "application/json" };
const BASE = {
  origin: "Chicago",
  destination: "Phoenix",
  arrivalDate: "2099-11-16",
  arrivalTime: null,
  monthlyBudgetMinor: 240000,
  housingStatus: "SEARCHING",
  housingBudgetMinor: 125000,
  transportPrefs: ["PUBLIC_TRANSIT"],
};

const put = (cookie: string, body: unknown) =>
  exports.default.fetch(
    "http://example.com/api/v1/onboarding",
    authed(cookie, { method: "PUT", headers: json, body: JSON.stringify(body) }),
  );
const me = async (cookie: string) =>
  MeResponseSchema.parse(
    await (await exports.default.fetch("http://example.com/api/v1/me", authed(cookie))).json(),
  );
const count = async (table: string, userId: string) =>
  (
    await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE user_id = ?`)
      .bind(userId)
      .first<{ n: number }>()
  )?.n;

describe("age attestation and consent (S-R1-032)", () => {
  it("AC1: with the box and the current versions it is 200 and /me reports it", async () => {
    const { cookie } = await signInAs("consent-ac1@example.com");
    expect((await me(cookie)).legal).toEqual({ ageConfirmed: false, needsAcceptance: true });
    expect((await put(cookie, { ...BASE, ...LEGAL_BODY })).status).toBe(200);
    expect((await me(cookie)).legal).toEqual({ ageConfirmed: true, needsAcceptance: false });
  });

  it("AC2: without ageConfirmed it is 422 and no profile, plan or task is written", async () => {
    const { cookie, userId } = await signInAs("consent-ac2@example.com");
    for (const body of [BASE, { ...BASE, ...LEGAL_BODY, ageConfirmed: false }]) {
      const res = await put(cookie, body);
      expect(res.status).toBe(422);
      expect(JSON.stringify(await res.json())).toContain("Confirm that you are 16 or older");
    }
    expect(await count("relocation_profile", userId)).toBe(0);
    expect(await count("profile", userId)).toBe(0);
    expect(await count("plan", userId)).toBe(0);
    expect(await count("task", userId)).toBe(0);
  });

  it("AC3: stale version strings are 422", async () => {
    const { cookie, userId } = await signInAs("consent-ac3@example.com");
    const stale = { ...BASE, ...LEGAL_BODY, acceptedTermsVersion: "2020-01" };
    const res = await put(cookie, stale);
    expect(res.status).toBe(422);
    expect(JSON.stringify(await res.json())).toContain("acceptedTermsVersion");
    const stalePrivacy = { ...BASE, ...LEGAL_BODY, acceptedPrivacyVersion: "old" };
    expect((await put(cookie, stalePrivacy)).status).toBe(422);
    expect(await count("relocation_profile", userId)).toBe(0);
  });

  it("AC4: an unticked analytics box is stored as denied; a ticked one as granted", async () => {
    const a = await signInAs("consent-ac4a@example.com");
    await put(a.cookie, { ...BASE, ...LEGAL_BODY });
    expect((await me(a.cookie)).profile.analyticsConsent).toBe("denied");
    const b = await signInAs("consent-ac4b@example.com");
    await put(b.cookie, { ...BASE, ...LEGAL_BODY, analyticsConsent: "granted" });
    expect((await me(b.cookie)).profile.analyticsConsent).toBe("granted");
  });

  it("a second onboarding does not need the box", async () => {
    const { cookie } = await signInAs("consent-again@example.com");
    await put(cookie, { ...BASE, ...LEGAL_BODY });
    expect((await put(cookie, { ...BASE, destination: "Tucson" })).status).toBe(200);
    expect((await me(cookie)).legal.ageConfirmed).toBe(true);
  });

  it("the stored attestation keeps the versions and time", async () => {
    const { cookie, userId } = await signInAs("consent-row@example.com");
    await put(cookie, { ...BASE, ...LEGAL_BODY });
    const row = await env.DB.prepare(
      "SELECT age_confirmed_at, terms_version, privacy_version FROM profile WHERE user_id = ?",
    )
      .bind(userId)
      .first<{ age_confirmed_at: number; terms_version: string; privacy_version: string }>();
    expect(row?.age_confirmed_at).toBeGreaterThan(0);
    expect(row?.terms_version).toBe("2026-11-beta");
    expect(row?.privacy_version).toBe("2026-11-beta");
  });
});
