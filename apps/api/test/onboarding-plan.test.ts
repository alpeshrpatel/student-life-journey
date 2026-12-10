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

const put = (cookie: string, body: unknown) =>
  exports.default.fetch(
    "http://example.com/api/v1/onboarding",
    authed(cookie, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...LEGAL_BODY, ...(body as object) }),
    }),
  );

async function all<T>(sql: string, ...params: unknown[]): Promise<T[]> {
  return (
    await env.DB.prepare(sql)
      .bind(...params)
      .all<T>()
  ).results;
}

const plansOf = (userId: string) =>
  all<{ version: number; trigger: string }>(
    "SELECT version, trigger FROM plan WHERE user_id = ? ORDER BY version",
    userId,
  );
const tasksOf = (userId: string) =>
  all<{ id: string; template_key: string; status: string }>(
    "SELECT id, template_key, status FROM task WHERE user_id = ?",
    userId,
  );
const eventsOf = (userId: string) =>
  all<{ type: string }>(
    "SELECT type FROM outbox_event WHERE user_id = ? ORDER BY created_at",
    userId,
  );

describe("PUT /api/v1/onboarding generates the baseline plan", () => {
  it("AC1 + AC5: a new user gets plan v1, a short list of OPEN tasks and two events, within 4 DB calls", async () => {
    const { cookie, userId } = await signInAs("plan-ac1@example.com");
    const res = await put(cookie, EXAMPLE);
    expect(res.status).toBe(200);
    expectDbCalls(res, 4);

    expect(await plansOf(userId)).toEqual([{ version: 1, trigger: "onboarding" }]);
    const tasks = await tasksOf(userId);
    expect(tasks.filter((t) => t.status === "OPEN").length).toBeGreaterThanOrEqual(12);
    const types = (await eventsOf(userId)).map((e) => e.type).sort();
    expect(types).toEqual(["OnboardingCompleted", "PlanEnhancementRequested"]);
  });

  it("AC2: the same body again keeps one plan version and no duplicate tasks", async () => {
    const { cookie, userId } = await signInAs("plan-ac2@example.com");
    await put(cookie, EXAMPLE);
    const before = await tasksOf(userId);
    const res = await put(cookie, EXAMPLE);
    expect(res.status).toBe(200);
    expect(await plansOf(userId)).toHaveLength(1);
    const after = await tasksOf(userId);
    expect(after).toHaveLength(before.length);
    expect(new Set(after.map((t) => t.template_key)).size).toBe(after.length);
    expect(await eventsOf(userId)).toHaveLength(2);
  });

  it("AC3: switching to SECURED writes v2, dismisses find-housing and adds confirm-move-in", async () => {
    const { cookie, userId } = await signInAs("plan-ac3@example.com");
    await put(cookie, EXAMPLE);
    const res = await put(cookie, { ...EXAMPLE, housingStatus: "SECURED" });
    expect(res.status).toBe(200);
    expect((await plansOf(userId)).map((p) => p.version)).toEqual([1, 2]);
    const byKey = new Map((await tasksOf(userId)).map((t) => [t.template_key, t.status]));
    expect(byKey.get("before.housing.find")).toBe("DISMISSED");
    expect(byKey.get("before.housing.confirm_move_in")).toBe("OPEN");
    const types = (await eventsOf(userId)).map((e) => e.type);
    expect(types.filter((t) => t === "OnboardingCompleted")).toHaveLength(1);
    expect(types.filter((t) => t === "PlanEnhancementRequested")).toHaveLength(2);
  });

  it("AC4: a failing task insert saves nothing and answers 500 with the error envelope", async () => {
    const { cookie, userId } = await signInAs("plan-ac4@example.com");
    // Simulates a task insert failing inside the batch (a trigger is the only way to fail after the read).
    await env.DB.prepare(
      `CREATE TRIGGER fail_task_ac4 BEFORE INSERT ON task WHEN NEW.user_id = '${userId}'
       BEGIN SELECT RAISE(ABORT, 'simulated task insert failure'); END`,
    ).run();
    try {
      const res = await put(cookie, EXAMPLE);
      expect(res.status).toBe(500);
      const body: { error: { code: string; requestId: string } } = await res.json();
      expect(body.error.code).toBe("INTERNAL");
      expect(body.error.requestId).toBeTruthy();
    } finally {
      await env.DB.prepare("DROP TRIGGER fail_task_ac4").run();
    }
    expect(await all("SELECT 1 FROM relocation_profile WHERE user_id = ?", userId)).toEqual([]);
    expect(await plansOf(userId)).toEqual([]);
    expect(await eventsOf(userId)).toEqual([]);
  });

  it("a DONE task stays DONE after re-onboarding", async () => {
    const { cookie, userId } = await signInAs("plan-done@example.com");
    await put(cookie, EXAMPLE);
    const target = (await tasksOf(userId)).find((t) => t.template_key === "day0.essentials_nearby");
    expect(target).toBeDefined();
    await env.DB.prepare("UPDATE task SET status = 'DONE', completed_at = 1 WHERE id = ?")
      .bind(target?.id)
      .run();
    await put(cookie, { ...EXAMPLE, arrivalDate: "2026-11-20" });
    const after = (await tasksOf(userId)).find((t) => t.id === target?.id);
    expect(after?.status).toBe("DONE");
    expect((await plansOf(userId)).map((p) => p.version)).toEqual([1, 2]);
  });
});
