import { DashboardResponseSchema, PastPlansResponseSchema } from "@slj/contracts";
import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { consoleLogger } from "../src/shared/logger.js";
import { authed, signInAs } from "./helpers/auth.js";
import { expectDbCalls, LEGAL_BODY } from "./helpers/db.js";
import { req } from "./helpers/request.js";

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
const NOW = Date.UTC(2026, 10, 4, 9, 0);
const json = { "content-type": "application/json" };

async function onboard(cookie: string): Promise<void> {
  const res = await exports.default.fetch(
    "http://example.com/api/v1/onboarding",
    authed(cookie, {
      method: "PUT",
      headers: json,
      body: JSON.stringify({ ...LEGAL_BODY, ...EXAMPLE }),
    }),
  );
  expect(res.status).toBe(200);
}

const patch = (cookie: string, body: unknown) =>
  req(
    buildApp(consoleLogger, { clock: { now: () => NOW } }),
    "/api/v1/relocation",
    authed(cookie, { method: "PATCH", headers: json, body: JSON.stringify(body) }),
  );

async function all<T>(sql: string, ...params: unknown[]): Promise<T[]> {
  return (
    await env.DB.prepare(sql)
      .bind(...params)
      .all<T>()
  ).results;
}
const plans = (userId: string) =>
  all<{ version: number; trigger: string }>(
    "SELECT version, trigger FROM plan WHERE user_id = ? ORDER BY version",
    userId,
  );
const tasks = (userId: string) =>
  all<{ id: string; template_key: string; status: string; due_date: string | null }>(
    "SELECT id, template_key, status, due_date FROM task WHERE user_id = ?",
    userId,
  );
const changedEvents = (userId: string) =>
  all<{ payload: string }>(
    "SELECT payload FROM outbox_event WHERE user_id = ? AND type = 'RelocationChanged'",
    userId,
  );
const dashboard = async (cookie: string) =>
  DashboardResponseSchema.parse(
    await (
      await req(
        buildApp(consoleLogger, { clock: { now: () => NOW } }),
        "/api/v1/dashboard",
        authed(cookie),
      )
    ).json(),
  );

describe("PATCH /api/v1/relocation", () => {
  it("AC1 + AC6: moving the arrival date by 3 days shifts open due dates and writes plan v2", async () => {
    const { cookie, userId } = await signInAs("reloc-ac1@example.com");
    await onboard(cookie);
    const before = await tasks(userId);
    const done = before.find((t) => t.template_key === "day0.essentials_nearby");
    await env.DB.prepare("UPDATE task SET status = 'DONE', completed_at = 1 WHERE id = ?")
      .bind(done?.id)
      .run();
    const countdown = (await dashboard(cookie)).daysUntilArrival;

    const res = await patch(cookie, { arrivalDate: "2026-11-19" });
    expect(res.status).toBe(200);
    expectDbCalls(res, 3);

    expect(await plans(userId)).toEqual([
      { version: 1, trigger: "onboarding" },
      { version: 2, trigger: "arrival_date_changed" },
    ]);
    const after = await tasks(userId);
    const open = before.find((t) => t.template_key === "before.housing.find" && t.due_date);
    const moved = after.find((t) => t.id === open?.id);
    expect(open?.due_date).toBeTruthy();
    const days = (a: string | null, b: string | null) =>
      (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000;
    expect(days(open?.due_date ?? null, moved?.due_date ?? null)).toBe(3);
    const doneAfter = after.find((t) => t.id === done?.id);
    expect(doneAfter?.status).toBe("DONE");
    expect(doneAfter?.due_date).toBe(done?.due_date);
    expect((await dashboard(cookie)).daysUntilArrival).toBe(countdown + 3);
  });

  it("AC2: SECURED dismisses find-housing and housing search stops being the first priority", async () => {
    const { cookie, userId } = await signInAs("reloc-ac2@example.com");
    await onboard(cookie);
    const res = await patch(cookie, { housingStatus: "SECURED" });
    expect(res.status).toBe(200);
    const body: { housingBudgetMinor: number | null } = await res.json();
    expect(body.housingBudgetMinor).toBeNull();
    const byKey = new Map((await tasks(userId)).map((t) => [t.template_key, t.status]));
    expect(byKey.get("before.housing.find")).toBe("DISMISSED");
    expect((await plans(userId)).at(-1)?.trigger).toBe("housing_status_changed");
    expect((await dashboard(cookie)).topPriorities[0]?.key).not.toBe("before.housing.find");
  });

  it("AC3: a budget-only change writes no plan version and one RelocationChanged event", async () => {
    const { cookie, userId } = await signInAs("reloc-ac3@example.com");
    await onboard(cookie);
    const res = await patch(cookie, { monthlyBudgetMinor: 300000 });
    expect(res.status).toBe(200);
    expect(await plans(userId)).toHaveLength(1);
    const events = await changedEvents(userId);
    expect(events).toHaveLength(1);
    expect(JSON.parse(events[0]?.payload ?? "{}")).toMatchObject({ changed: ["other"] });
  });

  it("AC4 (negative): identical values write no rows and no event", async () => {
    const { cookie, userId } = await signInAs("reloc-ac4@example.com");
    await onboard(cookie);
    const res = await patch(cookie, { arrivalDate: "2026-11-16", monthlyBudgetMinor: 240000 });
    expect(res.status).toBe(200);
    expect(await plans(userId)).toHaveLength(1);
    expect(await changedEvents(userId)).toHaveLength(0);
  });

  it("AC5 (negative): another user's session never touches this user's profile", async () => {
    const a = await signInAs("reloc-ac5a@example.com");
    const b = await signInAs("reloc-ac5b@example.com");
    await onboard(a.cookie);
    await onboard(b.cookie);
    const res = await patch(a.cookie, { destination: "Austin" });
    expect(res.status).toBe(200);
    const rows = await all<{ user_id: string; destination: string }>(
      "SELECT user_id, destination FROM relocation_profile WHERE user_id IN (?, ?)",
      a.userId,
      b.userId,
    );
    expect(new Map(rows.map((r) => [r.user_id, r.destination]))).toEqual(
      new Map([
        [a.userId, "Austin"],
        [b.userId, "Phoenix"],
      ]),
    );
    expect(await changedEvents(b.userId)).toHaveLength(0);
  });

  it("keeps the old plan read-only when the destination changes, for its owner only", async () => {
    const a = await signInAs("reloc-past-a@example.com");
    const b = await signInAs("reloc-past-b@example.com");
    await onboard(a.cookie);
    await onboard(b.cookie);
    const past = (cookie: string) =>
      req(
        buildApp(consoleLogger, { clock: { now: () => NOW } }),
        "/api/v1/plan/past",
        authed(cookie),
      );
    expect(await (await past(a.cookie)).json()).toEqual({ plans: [] });

    expect((await patch(a.cookie, { arrivalTime: "09:00" })).status).toBe(200);
    expect(await (await past(a.cookie)).json()).toEqual({ plans: [] });

    expect((await patch(a.cookie, { destination: "Austin" })).status).toBe(200);
    const mine = PastPlansResponseSchema.parse(await (await past(a.cookie)).json());
    expect(mine.plans).toHaveLength(1);
    expect(mine.plans[0]?.destination).toBe("Phoenix");
    expect(mine.plans[0]?.tasks.length).toBeGreaterThan(12);
    expect(await (await past(b.cookie)).json()).toEqual({ plans: [] });
  });

  it("switching to SEARCHING without a budget is allowed (the Housing screen asks for it)", async () => {
    const { cookie, userId } = await signInAs("reloc-422@example.com");
    await onboard(cookie);
    await patch(cookie, { housingStatus: "SECURED" });
    const res = await patch(cookie, { housingStatus: "SEARCHING" });
    expect(res.status).toBe(200);
    const rows = await all<{ housing_status: string; housing_budget_minor: number | null }>(
      "SELECT housing_status, housing_budget_minor FROM relocation_profile WHERE user_id = ?",
      userId,
    );
    expect(rows[0]).toEqual({ housing_status: "SEARCHING", housing_budget_minor: null });
  });

  it("an empty patch is rejected, a user who never onboarded gets 409", async () => {
    const { cookie } = await signInAs("reloc-empty@example.com");
    expect((await patch(cookie, {})).status).toBe(422);
    expect((await patch(cookie, { destination: "Austin" })).status).toBe(409);
  });
});
