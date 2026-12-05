import { PlanResponseSchema } from "@slj/contracts";
import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { authed, signInAs } from "./helpers/auth.js";
import { aRelocationProfile, expectDbCalls, LEGAL_BODY } from "./helpers/db.js";

const EXAMPLE = {
  origin: "Chicago",
  destination: "Phoenix",
  arrivalDate: "2026-11-16",
  arrivalTime: "15:40",
  monthlyBudgetMinor: 240000,
  housingStatus: "SEARCHING",
  housingBudgetMinor: 125000,
  transportPrefs: ["PUBLIC_TRANSIT"],
};

const call = (path: string, init?: RequestInit) =>
  exports.default.fetch(`http://example.com${path}`, init);
const getPlan = (cookie: string) => call("/api/v1/plan", authed(cookie));
const regenerate = (cookie: string) =>
  call("/api/v1/plan/regenerate", authed(cookie, { method: "POST" }));

async function onboarded(email: string, body: Record<string, unknown> = EXAMPLE) {
  const user = await signInAs(email);
  const res = await call(
    "/api/v1/onboarding",
    authed(user.cookie, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...LEGAL_BODY, ...body }),
    }),
  );
  expect(res.status).toBe(200);
  return user;
}

const planRows = async (userId: string) =>
  (
    await env.DB.prepare("SELECT version FROM plan WHERE user_id = ? ORDER BY version")
      .bind(userId)
      .all<{ version: number }>()
  ).results.map((r) => r.version);

describe("plan API", () => {
  it("AC1 + AC5: GET returns version 1, ordered tasks, not enhanced, within 2 DB calls", async () => {
    const { cookie } = await onboarded("plan-api-ac1@example.com");
    const res = await getPlan(cookie);
    expect(res.status).toBe(200);
    expectDbCalls(res, 2);
    const plan = PlanResponseSchema.parse(await res.json());
    expect(plan).toMatchObject({ version: 1, enhanced: false, lateArrival: false });
    expect(plan.summary.length).toBeGreaterThan(0);
    expect(plan.tasks.length).toBeGreaterThanOrEqual(30);
    const orders = plan.tasks.map((t) => t.sortOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });

  it("AC2 + AC5: regenerate writes v2 and keeps a DONE task DONE, within 4 DB calls", async () => {
    const { cookie } = await onboarded("plan-api-ac2@example.com");
    const first = PlanResponseSchema.parse(await (await getPlan(cookie)).json());
    const target = first.tasks[0];
    await call(
      `/api/v1/tasks/${target?.id ?? ""}`,
      authed(cookie, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: "DONE" }),
      }),
    );
    const res = await regenerate(cookie);
    expect(res.status).toBe(200);
    // Session, daily counter (S-R1-023), read batch, write batch.
    expectDbCalls(res, 4);
    const plan = PlanResponseSchema.parse(await res.json());
    expect(plan.version).toBe(2);
    expect(plan.tasks.find((t) => t.id === target?.id)?.status).toBe("DONE");
    expect(plan.tasks).toHaveLength(first.tasks.length);

    const reread = PlanResponseSchema.parse(await (await getPlan(cookie)).json());
    expect(reread.tasks).toEqual(plan.tasks);
  });

  it("AC3: twelve regenerations keep ten plan rows", async () => {
    const { cookie, userId } = await onboarded("plan-api-ac3@example.com");
    for (let i = 0; i < 12; i += 1) {
      // The daily limit (6) is not what this test is about.
      await env.DB.prepare("DELETE FROM usage_counter WHERE subject = ?").bind(userId).run();
      expect((await regenerate(cookie)).status).toBe(200);
    }
    const versions = await planRows(userId);
    expect(versions).toHaveLength(10);
    expect(versions.at(-1)).toBe(13);
  });

  it("AC4: no profile → 409 ONBOARDING_REQUIRED on both routes", async () => {
    const { cookie } = await signInAs("plan-api-ac4@example.com");
    for (const res of [await getPlan(cookie), await regenerate(cookie)]) {
      expect(res.status).toBe(409);
      expect((await res.json<{ error: { code: string } }>()).error.code).toBe(
        "ONBOARDING_REQUIRED",
      );
    }
  });

  it("late arrival flag follows the arrival time", async () => {
    const { cookie } = await onboarded("plan-api-late@example.com", {
      ...EXAMPLE,
      arrivalTime: "23:10",
    });
    const plan = PlanResponseSchema.parse(await (await getPlan(cookie)).json());
    expect(plan.lateArrival).toBe(true);
  });

  it("an R0 user without a plan gets one on first GET", async () => {
    const { cookie, userId } = await signInAs("plan-api-r0@example.com");
    const p = aRelocationProfile({ onboardingCompletedAt: Date.now() });
    const now = Date.now();
    await env.DB.prepare(
      `INSERT INTO relocation_profile (user_id, origin, destination, arrival_date, arrival_time,
        housing_status, transport_prefs, onboarding_completed_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        userId,
        p.origin,
        p.destination,
        p.arrivalDate,
        p.arrivalTime,
        p.housingStatus,
        JSON.stringify(p.transportPrefs),
        now,
        now,
        now,
      )
      .run();
    expect(await planRows(userId)).toEqual([]);
    const plan = PlanResponseSchema.parse(await (await getPlan(cookie)).json());
    expect(plan.version).toBe(1);
    expect(plan.tasks.length).toBeGreaterThan(20);
    expect(await planRows(userId)).toEqual([1]);
    expect(PlanResponseSchema.parse(await (await getPlan(cookie)).json()).version).toBe(1);
  });
});
