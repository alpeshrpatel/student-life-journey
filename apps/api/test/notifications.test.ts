import {
  DataExportSchema,
  NotificationListResponseSchema,
  type NotificationListResponse,
} from "@slj/contracts";
import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { buildContainer } from "../src/composition/container.js";
import { runRetention } from "../src/cron/retention.js";
import { authed, signInAs } from "./helpers/auth.js";

const DAY = 24 * 60 * 60 * 1000;
const ctx = { waitUntil: () => undefined, passThroughOnException: () => undefined } as never;
let tick = 1_800_000_000_000;
const service = () =>
  buildContainer(env, ctx, { clock: { now: () => (tick += 1000) } }).notifications;

const call = (cookie: string, method: string, path: string) =>
  exports.default.fetch(`http://example.com${path}`, authed(cookie, { method }));
const list = async (cookie: string): Promise<NotificationListResponse> =>
  NotificationListResponseSchema.parse(
    await (await call(cookie, "GET", "/api/v1/notifications")).json(),
  );

const payload = (key: string) => ({
  key,
  title: `Title ${key}`,
  body: "Body",
  actionUrl: "/dashboard",
});

describe("notifications (S-R2-033)", () => {
  it("AC1: the same key twice makes one row and the second call says false", async () => {
    const { userId } = await signInAs("n-dup@example.com");
    const svc = service();
    expect(await svc.create(userId, payload("arrival_7d"))).toBe(true);
    expect(await svc.create(userId, payload("arrival_7d"))).toBe(false);
    const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM notification WHERE user_id = ?")
      .bind(userId)
      .first<{ n: number }>();
    expect(row?.n).toBe(1);
  });

  it("AC2: three reminders with one read list newest first and count two unread", async () => {
    const { cookie, userId } = await signInAs("n-list@example.com");
    const svc = service();
    for (const key of ["a", "b", "c"]) await svc.create(userId, payload(key));
    const first = await list(cookie);
    expect(first.notifications.map((n) => n.key)).toEqual(["c", "b", "a"]);
    const target = first.notifications[1]?.id ?? "";
    expect((await call(cookie, "POST", `/api/v1/notifications/${target}/read`)).status).toBe(204);
    // Reading it again is fine.
    expect((await call(cookie, "POST", `/api/v1/notifications/${target}/read`)).status).toBe(204);
    const after = await list(cookie);
    expect(after.unreadCount).toBe(2);
    expect(after.notifications.map((n) => n.read)).toEqual([false, true, false]);
  });

  it("AC3: read-all leaves nothing unread", async () => {
    const { cookie, userId } = await signInAs("n-all@example.com");
    const svc = service();
    await svc.create(userId, payload("a"));
    await svc.create(userId, payload("b"));
    expect((await call(cookie, "POST", "/api/v1/notifications/read-all")).status).toBe(204);
    expect((await list(cookie)).unreadCount).toBe(0);
  });

  it("AC4: another person cannot mark it read; they get 404 and it stays unread", async () => {
    const a = await signInAs("n-owner@example.com");
    const b = await signInAs("n-other@example.com");
    await service().create(a.userId, payload("a"));
    const id = (await list(a.cookie)).notifications[0]?.id ?? "";
    expect((await call(b.cookie, "POST", `/api/v1/notifications/${id}/read`)).status).toBe(404);
    expect((await list(a.cookie)).unreadCount).toBe(1);
  });

  it("AC5: a link to another site is refused", async () => {
    const { userId } = await signInAs("n-evil@example.com");
    for (const actionUrl of ["https://evil.example", "//evil.example", "dashboard"]) {
      await expect(service().create(userId, { ...payload("x"), actionUrl })).rejects.toThrow();
    }
  });

  it("AC6: the export includes reminders and the purge removes ones past 90 days", async () => {
    const { cookie, userId } = await signInAs("n-export@example.com");
    const svc = service();
    await svc.create(userId, payload("keep"));
    await svc.create(userId, payload("old"));
    await env.DB.prepare("UPDATE notification SET created_at = ? WHERE user_id = ? AND key = 'old'")
      .bind(tick - 91 * DAY, userId)
      .run();
    const exported = DataExportSchema.parse(
      await (await call(cookie, "POST", "/api/v1/me/export")).json(),
    );
    expect(exported.notifications).toHaveLength(2);
    await runRetention(buildContainer(env, ctx, { clock: { now: () => tick } }), tick);
    expect((await list(cookie)).notifications.map((n) => n.key)).toEqual(["keep"]);
  });

  it("AC7: each route uses few database calls", async () => {
    const { cookie } = await signInAs("n-calls@example.com");
    for (const [method, path] of [
      ["GET", "/api/v1/notifications"],
      ["POST", "/api/v1/notifications/read-all"],
    ] as const) {
      const res = await call(cookie, method, path);
      expect(Number(res.headers.get("x-db-calls") ?? 0), path).toBeLessThanOrEqual(3);
    }
  });

  it("a signed-out caller gets 401", async () => {
    expect((await exports.default.fetch("http://example.com/api/v1/notifications")).status).toBe(
      401,
    );
  });
});
