import { DashboardResponseSchema } from "@slj/contracts";
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { consoleLogger } from "../src/shared/logger.js";
import { authed, signInAs } from "./helpers/auth.js";
import { expectDbCalls, LEGAL_BODY } from "./helpers/db.js";
import { req } from "./helpers/request.js";

const PROFILE = {
  origin: "Chicago",
  destination: "Phoenix",
  arrivalDate: "2026-11-16",
  arrivalTime: "15:40",
  monthlyBudgetMinor: 240000,
  housingStatus: "SEARCHING",
  housingBudgetMinor: 125000,
  transportPrefs: ["PUBLIC_TRANSIT"],
};

/** 2026-11-04 09:00 UTC: 12 days before arrival. */
const TWELVE_DAYS_BEFORE = Date.UTC(2026, 10, 4, 9, 0);
const appAt = (nowMs: number) => buildApp(consoleLogger, { clock: { now: () => nowMs } });

async function onboarded(email: string, now = TWELVE_DAYS_BEFORE, body = PROFILE) {
  const user = await signInAs(email, "Alex");
  const res = await req(
    appAt(now),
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

async function dashboard(cookie: string, now = TWELVE_DAYS_BEFORE) {
  const res = await req(appAt(now), "/api/v1/dashboard", authed(cookie));
  expect(res.status).toBe(200);
  return { res, body: DashboardResponseSchema.parse(await res.json()) };
}

describe("GET /api/v1/dashboard (ranked)", () => {
  it("AC1 + AC5: searching 12 days out puts find-housing first and points at Housing, in 2 DB calls", async () => {
    const { cookie } = await onboarded("rank-ac1@example.com");
    const { res, body } = await dashboard(cookie);
    expectDbCalls(res, 2);
    const first = body.topPriorities[0];
    expect(first?.key).toBe("before.housing.find");
    expect(first?.id).toEqual(expect.any(String));
    expect(body.nextAction).toMatchObject({ taskId: first?.id, screen: "housing" });
    expect(body.openTaskCount).toBeGreaterThanOrEqual(12);
  });

  it("at most four priorities", async () => {
    const { cookie } = await onboarded("rank-four@example.com");
    const { body } = await dashboard(cookie);
    expect(body.topPriorities).toHaveLength(4);
    expect(new Set(body.topPriorities.map((p) => p.id)).size).toBe(4);
  });

  it("AC2: a completed task disappears and doneTaskCount is 1", async () => {
    const { cookie } = await onboarded("rank-ac2@example.com");
    const before = (await dashboard(cookie)).body;
    const id = before.topPriorities[0]?.id ?? "";
    const done = await req(
      appAt(TWELVE_DAYS_BEFORE),
      `/api/v1/tasks/${id}`,
      authed(cookie, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: "DONE" }),
      }),
    );
    expect(done.status).toBe(200);
    const after = (await dashboard(cookie)).body;
    expect(after.topPriorities.map((p) => p.id)).not.toContain(id);
    expect(after.doneTaskCount).toBe(1);
    expect(after.openTaskCount).toBe(before.openTaskCount - 1);
  });

  it("AC3: with every task done there are no priorities and no next action", async () => {
    const { cookie, userId } = await onboarded("rank-ac3@example.com");
    await env.DB.prepare("UPDATE task SET status = 'DONE', completed_at = 1 WHERE user_id = ?")
      .bind(userId)
      .run();
    const { body } = await dashboard(cookie);
    expect(body.topPriorities).toEqual([]);
    expect(body.nextAction).toBeNull();
    expect(body.openTaskCount).toBe(0);
  });

  it("journeyPhase is ARRIVAL_DAY on the arrival date in the destination time zone", async () => {
    const { cookie, userId } = await onboarded("rank-tz@example.com");
    await env.DB.prepare(
      "UPDATE relocation_profile SET destination_tz = 'America/Phoenix' WHERE user_id = ?",
    )
      .bind(userId)
      .run();
    // 2026-11-17 05:00 UTC is still 16 November (22:00) in Phoenix.
    const { body } = await dashboard(cookie, Date.UTC(2026, 10, 17, 5, 0));
    expect(body.daysUntilArrival).toBe(0);
    expect(body.journeyPhase).toBe("ARRIVAL_DAY");
  });
});
