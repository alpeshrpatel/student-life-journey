import { TaskListResponseSchema, TaskSchema } from "@slj/contracts";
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
  transportPrefs: ["PUBLIC_TRANSIT"],
};

const call = (path: string, init?: RequestInit) =>
  exports.default.fetch(`http://example.com${path}`, init);

const send = (cookie: string, method: string, path: string, body?: unknown, headers = {}) =>
  call(
    path,
    authed(cookie, {
      method,
      headers: { "content-type": "application/json", ...headers },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );

async function onboarded(email: string) {
  const user = await signInAs(email);
  const res = await send(user.cookie, "PUT", "/api/v1/onboarding", { ...LEGAL_BODY, ...EXAMPLE });
  expect(res.status).toBe(200);
  return user;
}

async function openTasks(cookie: string) {
  const res = await call("/api/v1/tasks?status=OPEN", authed(cookie));
  return TaskListResponseSchema.parse(await res.json()).tasks;
}

const errorCode = async (res: Response) =>
  (await res.json<{ error: { code: string; message: string } }>()).error;

describe("tasks API", () => {
  it("AC1 + AC6: lists only OPEN tasks in sortOrder within 3 DB calls", async () => {
    const { cookie, userId } = await onboarded("tasks-ac1@example.com");
    await env.DB.prepare(
      "UPDATE task SET status = 'DISMISSED' WHERE user_id = ? AND template_key = 'before.housing.find'",
    )
      .bind(userId)
      .run();
    const res = await call("/api/v1/tasks?status=OPEN", authed(cookie));
    expect(res.status).toBe(200);
    expectDbCalls(res, 3);
    const { tasks } = TaskListResponseSchema.parse(await res.json());
    expect(tasks.length).toBeGreaterThan(10);
    expect(tasks.every((t) => t.status === "OPEN")).toBe(true);
    const orders = tasks.map((t) => t.sortOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });

  it("AC2 + AC6: DONE then OPEN sets and clears completedAt, with two events", async () => {
    const { cookie, userId } = await onboarded("tasks-ac2@example.com");
    const [task] = await openTasks(cookie);
    const id = task?.id ?? "";

    const done = await send(cookie, "PATCH", `/api/v1/tasks/${id}`, { status: "DONE" });
    expect(done.status).toBe(200);
    expectDbCalls(done, 3);
    const doneBody = TaskSchema.parse(await done.json());
    expect(doneBody.status).toBe("DONE");
    expect(doneBody.completedAt).not.toBeNull();

    const again = await send(cookie, "PATCH", `/api/v1/tasks/${id}`, { status: "DONE" });
    expect(TaskSchema.parse(await again.json()).completedAt).toBe(doneBody.completedAt);

    const reopened = TaskSchema.parse(
      await (await send(cookie, "PATCH", `/api/v1/tasks/${id}`, { status: "OPEN" })).json(),
    );
    expect(reopened.completedAt).toBeNull();

    const events = await env.DB.prepare(
      "SELECT payload FROM outbox_event WHERE user_id = ? AND type = 'TaskStatusChanged'",
    )
      .bind(userId)
      .all<{ payload: string }>();
    expect(events.results.map((e) => (JSON.parse(e.payload) as { status: string }).status)).toEqual(
      ["DONE", "OPEN"],
    );
  });

  it("AC3 + AC6: the same Idempotency-Key twice creates one task", async () => {
    const { cookie, userId } = await onboarded("tasks-ac3@example.com");
    const body = { title: "Buy a desk lamp" };
    const first = await send(cookie, "POST", "/api/v1/tasks", body, {
      "idempotency-key": "create-lamp-01",
    });
    const second = await send(cookie, "POST", "/api/v1/tasks", body, {
      "idempotency-key": "create-lamp-01",
    });
    expect([first.status, second.status]).toEqual([201, 201]);
    expect(second.headers.get("idempotent-replay")).toBe("true");
    const created = TaskSchema.parse(await first.json());
    expect(created).toMatchObject({
      source: "USER",
      status: "OPEN",
      priority: "MEDIUM",
      category: "DAILY_LIVING",
    });
    const rows = await env.DB.prepare(
      "SELECT count(*) AS n FROM task WHERE user_id = ? AND source = 'USER'",
    )
      .bind(userId)
      .first<{ n: number }>();
    expect(rows?.n).toBe(1);

    const plain = await send(cookie, "POST", "/api/v1/tasks", { title: "Without a key" });
    expect(plain.status).toBe(201);
    // Session, daily counter (S-R1-023), then the create itself (read + write).
    expectDbCalls(plain, 4);
  });

  it("AC4: another user's task is 404 for PATCH and DELETE and stays unchanged", async () => {
    const alice = await onboarded("tasks-ac4-a@example.com");
    const bob = await onboarded("tasks-ac4-b@example.com");
    const own = TaskSchema.parse(
      await (await send(alice.cookie, "POST", "/api/v1/tasks", { title: "Alice's errand" })).json(),
    );
    expect(
      (await send(bob.cookie, "PATCH", `/api/v1/tasks/${own.id}`, { status: "DONE" })).status,
    ).toBe(404);
    expect((await send(bob.cookie, "DELETE", `/api/v1/tasks/${own.id}`)).status).toBe(404);
    expect(
      (await send(bob.cookie, "PATCH", "/api/v1/tasks/no-such-task", { status: "DONE" })).status,
    ).toBe(404);
    const still = (await openTasks(alice.cookie)).find((t) => t.id === own.id);
    expect(still?.status).toBe("OPEN");
  });

  it("AC5: a BASELINE task cannot be renamed (422) or deleted (409)", async () => {
    const { cookie } = await onboarded("tasks-ac5@example.com");
    const baseline = (await openTasks(cookie)).find((t) => t.source === "BASELINE");
    const id = baseline?.id ?? "";
    const rename = await send(cookie, "PATCH", `/api/v1/tasks/${id}`, { title: "My own words" });
    expect(rename.status).toBe(422);
    expect((await errorCode(rename)).message).toBe("Only your own tasks can be renamed");
    const del = await send(cookie, "DELETE", `/api/v1/tasks/${id}`);
    expect(del.status).toBe(409);
    expect(await errorCode(del)).toMatchObject({
      code: "CONFLICT",
      message: "Dismiss this task instead",
    });
  });

  it("a USER task can be renamed and deleted (204) within 3 DB calls", async () => {
    const { cookie } = await onboarded("tasks-user@example.com");
    const own = TaskSchema.parse(
      await (await send(cookie, "POST", "/api/v1/tasks", { title: "Call home" })).json(),
    );
    const renamed = await send(cookie, "PATCH", `/api/v1/tasks/${own.id}`, { title: "Call mum" });
    expect(TaskSchema.parse(await renamed.json()).title).toBe("Call mum");
    const del = await send(cookie, "DELETE", `/api/v1/tasks/${own.id}`);
    expect(del.status).toBe(204);
    expectDbCalls(del, 3);
    expect((await openTasks(cookie)).some((t) => t.id === own.id)).toBe(false);
  });

  it("validates titles and empty patches", async () => {
    const { cookie } = await onboarded("tasks-validate@example.com");
    expect((await send(cookie, "POST", "/api/v1/tasks", { title: "ab" })).status).toBe(422);
    const [task] = await openTasks(cookie);
    expect((await send(cookie, "PATCH", `/api/v1/tasks/${task?.id ?? ""}`, {})).status).toBe(422);
  });

  it("a created task gets its phase from the journey", async () => {
    const { cookie } = await onboarded("tasks-phase@example.com");
    const at = (iso: string) => buildApp(consoleLogger, { clock: { now: () => Date.parse(iso) } });
    const create = async (iso: string) =>
      TaskSchema.parse(
        await (
          await req(
            at(iso),
            "/api/v1/tasks",
            authed(cookie, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ title: `Errand ${iso}` }),
            }),
          )
        ).json(),
      );
    expect((await create("2026-11-01T12:00:00Z")).phase).toBe("BEFORE_ARRIVAL");
    const dayThree = await create("2026-11-18T18:00:00Z");
    expect(dayThree).toMatchObject({ phase: "FIRST_7_DAYS", dayIndex: 3 });
    expect((await create("2026-12-30T12:00:00Z")).phase).toBe("ONGOING");
  });

  it("not onboarded → 409 ONBOARDING_REQUIRED on create", async () => {
    const { cookie } = await signInAs("tasks-new@example.com");
    const res = await send(cookie, "POST", "/api/v1/tasks", { title: "Too early" });
    expect(res.status).toBe(409);
    expect((await errorCode(res)).code).toBe("ONBOARDING_REQUIRED");
  });
});
