import { DashboardResponseSchema } from "@slj/contracts";
import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { consoleLogger } from "../src/shared/logger.js";
import { authed, signInAs } from "./helpers/auth.js";
import { expectDbCalls, LEGAL_BODY } from "./helpers/db.js";
import { req } from "./helpers/request.js";

const EXAMPLE_PROFILE = {
  origin: "Chicago",
  destination: "Phoenix",
  arrivalDate: "2026-11-16",
  arrivalTime: "15:40",
  monthlyBudgetMinor: 240000,
  housingStatus: "SEARCHING",
  housingBudgetMinor: 125000,
  transportPrefs: ["PUBLIC_TRANSIT", "RIDESHARE"],
};

/** The R0 header fields are unchanged; priorities now come from the ranked plan (S-R1-020). */
const EXAMPLE_HEADER = {
  greetingName: "Alex",
  origin: "Chicago",
  destination: "Phoenix",
  arrivalDate: "2026-11-16",
  arrivalTime: "15:40",
  daysUntilArrival: 12,
  housingStatus: "SEARCHING",
  housingBudgetMinor: 125000,
  currency: "USD",
  journeyPhase: "PRE_ARRIVAL",
  lateArrival: false,
  doneTaskCount: 0,
};

/** 2026-11-04 09:00 UTC: 12 days before the example arrival. */
const TWELVE_DAYS_BEFORE = Date.UTC(2026, 10, 4, 9, 0);

const appAt = (nowMs: number) => buildApp(consoleLogger, { clock: { now: () => nowMs } });

async function onboard(cookie: string, body: Record<string, unknown>): Promise<void> {
  const res = await exports.default.fetch(
    "http://example.com/api/v1/onboarding",
    authed(cookie, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...LEGAL_BODY, ...body }),
    }),
  );
  expect(res.status).toBe(200);
}

describe("GET /api/v1/dashboard", () => {
  it("AC1: the example profile 12 days out gives the example body", async () => {
    const { cookie } = await signInAs("dash-ac1@example.com", "Alex Rivera");
    await onboard(cookie, EXAMPLE_PROFILE);
    const res = await req(appAt(TWELVE_DAYS_BEFORE), "/api/v1/dashboard", authed(cookie));
    expect(res.status).toBe(200);
    const body = DashboardResponseSchema.parse(await res.json());
    expect(body).toMatchObject(EXAMPLE_HEADER);
    expect(body.topPriorities[0]).toMatchObject({
      key: "before.housing.find",
      category: "HOUSING",
    });
  });

  it("AC2: SECURED housing 5 days out gives airport transport", async () => {
    const { cookie } = await signInAs("dash-ac2@example.com", "Sam");
    await onboard(cookie, { ...EXAMPLE_PROFILE, housingStatus: "SECURED" });
    const res = await req(
      appAt(Date.UTC(2026, 10, 11, 12, 0)),
      "/api/v1/dashboard",
      authed(cookie),
    );
    const body = DashboardResponseSchema.parse(await res.json());
    expect(body.daysUntilArrival).toBe(5);
    expect(body.housingBudgetMinor).toBeNull();
    expect(body.topPriorities.length).toBeGreaterThan(0);
    expect(body.topPriorities.map((p) => p.key)).not.toContain("before.housing.find");
    expect(body.nextAction?.screen).not.toBe("housing");
  });

  it("arrival today is 0 days", async () => {
    const { cookie } = await signInAs("dash-today@example.com", "Robin");
    await onboard(cookie, EXAMPLE_PROFILE);
    const res = await req(
      appAt(Date.UTC(2026, 10, 16, 23, 0)),
      "/api/v1/dashboard",
      authed(cookie),
    );
    const body = DashboardResponseSchema.parse(await res.json());
    expect(body.daysUntilArrival).toBe(0);
    expect(body.journeyPhase).toBe("ARRIVAL_DAY");
  });

  it("a blank name gives a null greetingName", async () => {
    const { cookie } = await signInAs("dash-noname@example.com", " ");
    await onboard(cookie, EXAMPLE_PROFILE);
    const res = await req(appAt(TWELVE_DAYS_BEFORE), "/api/v1/dashboard", authed(cookie));
    const body = DashboardResponseSchema.parse(await res.json());
    expect(body.greetingName).toBeNull();
  });

  it("the name typed in the start flow wins over the sign-in name", async () => {
    const { cookie } = await signInAs("dash-display@example.com", "Alex Rivera");
    await onboard(cookie, EXAMPLE_PROFILE);
    const patch = await exports.default.fetch(
      "http://example.com/api/v1/me",
      authed(cookie, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ displayName: "Amar" }),
      }),
    );
    expect(patch.status).toBe(200);
    const res = await req(appAt(TWELVE_DAYS_BEFORE), "/api/v1/dashboard", authed(cookie));
    expect(DashboardResponseSchema.parse(await res.json()).greetingName).toBe("Amar");
  });

  it("AC3: a signed-in user without a profile gets 409 ONBOARDING_REQUIRED", async () => {
    const { cookie } = await signInAs("dash-none@example.com");
    const res = await exports.default.fetch("http://example.com/api/v1/dashboard", authed(cookie));
    expect(res.status).toBe(409);
    const body: { error: { code: string } } = await res.json();
    expect(body.error.code).toBe("ONBOARDING_REQUIRED");
  });

  it("AC3: no session is 401", async () => {
    const res = await exports.default.fetch("http://example.com/api/v1/dashboard");
    expect(res.status).toBe(401);
  });

  it("AC4: uses at most 2 database calls", async () => {
    const { cookie } = await signInAs("dash-ac4@example.com", "Alex");
    await onboard(cookie, EXAMPLE_PROFILE);
    const res = await req(appAt(TWELVE_DAYS_BEFORE), "/api/v1/dashboard", authed(cookie));
    expect(res.status).toBe(200);
    expectDbCalls(res, 2);
  });

  it("refreshes a plan made from the old template set once: trivial steps go, done ones stay", async () => {
    const { cookie, userId } = await signInAs("dash-refresh@example.com");
    await onboard(cookie, { ...EXAMPLE_PROFILE, origin: "India" });
    const insert = (id: string, key: string, status: string) =>
      env.DB.prepare(
        `INSERT INTO task (id, user_id, title, priority, phase, category, status, source,
          template_key, sort_order, created_at, updated_at)
         VALUES (?, ?, 'Old step', 'HIGH', 'FIRST_24_HOURS', 'HOUSING', ?, 'BASELINE', ?, 1, 1, 1)`,
      )
        .bind(id, userId, status, key)
        .run();
    await insert("old-check-in", "day0.confirm_check_in", "OPEN");
    await insert("old-charged", "day0.charge_devices", "DONE");
    await env.DB.prepare("UPDATE plan SET context_hash = 'before-dec-2026' WHERE user_id = ?")
      .bind(userId)
      .run();

    const first = await req(appAt(TWELVE_DAYS_BEFORE), "/api/v1/dashboard", authed(cookie));
    expect(DashboardResponseSchema.parse(await first.json()).planRefreshed).toBe(true);
    const status = async (id: string) =>
      (
        await env.DB.prepare("SELECT status FROM task WHERE id = ?")
          .bind(id)
          .first<{ status: string }>()
      )?.status;
    expect(await status("old-check-in")).toBe("DISMISSED");
    expect(await status("old-charged")).toBe("DONE");

    // Once refreshed, the plan is current: two database calls and no second refresh.
    const second = await req(appAt(TWELVE_DAYS_BEFORE), "/api/v1/dashboard", authed(cookie));
    expectDbCalls(second, 2);
    expect(DashboardResponseSchema.parse(await second.json()).planRefreshed).toBe(false);
  });
});
