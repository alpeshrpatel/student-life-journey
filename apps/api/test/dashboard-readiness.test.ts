import { DashboardResponseSchema, TaskListResponseSchema } from "@slj/contracts";
import { computeReadiness } from "@slj/domain";
import { exports } from "cloudflare:workers";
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
  transportPrefs: ["PUBLIC_TRANSIT"],
};
const NOW = Date.UTC(2026, 10, 4, 9, 0);
const app = (flags: { readinessEnabled?: boolean } = {}) =>
  buildApp(consoleLogger, { clock: { now: () => NOW }, flags });

const send = (cookie: string, method: string, path: string, body?: unknown) =>
  exports.default.fetch(
    `http://example.com${path}`,
    authed(cookie, {
      method,
      headers: { "content-type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );

async function onboarded(email: string) {
  const user = await signInAs(email);
  expect(
    (await send(user.cookie, "PUT", "/api/v1/onboarding", { ...LEGAL_BODY, ...EXAMPLE })).status,
  ).toBe(200);
  return user;
}

const dashboard = async (cookie: string, flags?: { readinessEnabled?: boolean }) => {
  const res = await req(app(flags), "/api/v1/dashboard", authed(cookie));
  expect(res.status).toBe(200);
  return { res, body: DashboardResponseSchema.parse(await res.json()) };
};

const openTasks = async (cookie: string) =>
  TaskListResponseSchema.parse(
    await (await send(cookie, "GET", "/api/v1/tasks?status=OPEN")).json(),
  ).tasks;

describe("GET /api/v1/dashboard readiness (S-R2-010)", () => {
  it("AC1 + AC4: the score equals computeReadiness over the same tasks, nine categories, 2 DB calls", async () => {
    const { cookie } = await onboarded("ready-ac1@example.com");
    const tasks = await openTasks(cookie);
    for (const t of tasks.slice(0, 2)) {
      await send(cookie, "PATCH", `/api/v1/tasks/${t.id}`, { status: "DONE" });
    }
    const after = await openTasks(cookie);
    const done = new Set(tasks.slice(0, 2).map((t) => t.id));
    const expected = computeReadiness([
      ...tasks.filter((t) => done.has(t.id)).map((t) => ({ ...t, status: "DONE" as const })),
      ...after,
    ]);
    const { res, body } = await dashboard(cookie);
    expect(body.readiness?.score).toBe(expected.score);
    expect(body.readiness?.categories).toHaveLength(9);
    expect(body.readiness?.categories).toEqual(expected.categories);
    expectDbCalls(res, 2);
  });

  it("AC2: with the flag off, readiness is null and the rest is unchanged", async () => {
    const { cookie } = await onboarded("ready-ac2@example.com");
    const on = await dashboard(cookie);
    const off = await dashboard(cookie, { readinessEnabled: false });
    expect(off.body.readiness).toBeNull();
    expect({ ...off.body, readiness: null }).toEqual({ ...on.body, readiness: null });
    expect(on.body.readiness).not.toBeNull();
  });

  it("AC3: completing a task through PATCH never lowers the next score", async () => {
    const { cookie } = await onboarded("ready-ac3@example.com");
    const before = (await dashboard(cookie)).body.readiness?.score ?? 0;
    const [first] = await openTasks(cookie);
    expect(first).toBeDefined();
    await send(cookie, "PATCH", `/api/v1/tasks/${first?.id ?? ""}`, { status: "DONE" });
    const after = (await dashboard(cookie)).body.readiness?.score ?? 0;
    expect(after).toBeGreaterThanOrEqual(before);
  });

  it("AC5: another user's tasks never count", async () => {
    const a = await onboarded("ready-ac5a@example.com");
    const b = await onboarded("ready-ac5b@example.com");
    for (const t of await openTasks(a.cookie)) {
      await send(a.cookie, "PATCH", `/api/v1/tasks/${t.id}`, { status: "DONE" });
    }
    expect((await dashboard(a.cookie)).body.readiness?.score).toBe(100);
    expect((await dashboard(b.cookie)).body.readiness?.score).toBe(0);
  });
});
