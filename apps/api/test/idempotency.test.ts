import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { idempotent } from "../src/http/middleware/idempotency.js";
import { requireSession } from "../src/http/middleware/session.js";
import { consoleLogger } from "../src/shared/logger.js";
import { authed, signInAs } from "./helpers/auth.js";
import { expectDbCalls } from "./helpers/db.js";
import { req } from "./helpers/request.js";

/** A test app with a throwaway route that counts handler runs. */
function testApp() {
  const app = buildApp(consoleLogger);
  const runs = { count: 0 };
  app.post("/api/v1/_idem", requireSession, idempotent(), async (c) => {
    runs.count += 1;
    const body: { fail?: boolean; value?: string } = await c.req.json();
    if (body.fail === true) return c.json({ error: { code: "VALIDATION_FAILED" } }, 422);
    return c.json({ run: runs.count, value: body.value ?? null }, 201);
  });
  return { app, runs };
}

function post(cookie: string, body: unknown, key?: string): RequestInit {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (key !== undefined) headers["idempotency-key"] = key;
  return authed(cookie, { method: "POST", headers, body: JSON.stringify(body) });
}

describe("idempotent()", () => {
  it("AC1 + AC5: the same key and body replays the first response without running the handler", async () => {
    const { app, runs } = testApp();
    const { cookie } = await signInAs("idem-ac1@example.com");
    const first = await req(app, "/api/v1/_idem", post(cookie, { value: "a" }, "key-ac1-0001"));
    const second = await req(app, "/api/v1/_idem", post(cookie, { value: "a" }, "key-ac1-0001"));
    expect(runs.count).toBe(1);
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(await second.text()).toBe(await first.text());
    expect(first.headers.get("idempotent-replay")).toBeNull();
    expect(second.headers.get("idempotent-replay")).toBe("true");
    expectDbCalls(second, 2);
  });

  it("AC2: the same key with a different body is 409 IDEMPOTENCY_CONFLICT", async () => {
    const { app, runs } = testApp();
    const { cookie } = await signInAs("idem-ac2@example.com");
    await req(app, "/api/v1/_idem", post(cookie, { value: "a" }, "key-ac2-0001"));
    const res = await req(app, "/api/v1/_idem", post(cookie, { value: "b" }, "key-ac2-0001"));
    expect(res.status).toBe(409);
    const body: { error: { code: string } } = await res.json();
    expect(body.error.code).toBe("IDEMPOTENCY_CONFLICT");
    expect(runs.count).toBe(1);
  });

  it("AC3: without the header the handler runs every time", async () => {
    const { app, runs } = testApp();
    const { cookie } = await signInAs("idem-ac3@example.com");
    await req(app, "/api/v1/_idem", post(cookie, { value: "a" }));
    await req(app, "/api/v1/_idem", post(cookie, { value: "a" }));
    expect(runs.count).toBe(2);
  });

  it("AC4: an error response is not stored, so a retry runs the handler again", async () => {
    const { app, runs } = testApp();
    const { cookie } = await signInAs("idem-ac4@example.com");
    const a = await req(app, "/api/v1/_idem", post(cookie, { fail: true }, "key-ac4-0001"));
    const b = await req(app, "/api/v1/_idem", post(cookie, { fail: true }, "key-ac4-0001"));
    expect([a.status, b.status]).toEqual([422, 422]);
    expect(runs.count).toBe(2);
  });

  it("keys are scoped per user", async () => {
    const { app, runs } = testApp();
    const alice = await signInAs("idem-alice@example.com");
    const bob = await signInAs("idem-bob@example.com");
    await req(app, "/api/v1/_idem", post(alice.cookie, { value: "a" }, "shared-key-01"));
    const res = await req(app, "/api/v1/_idem", post(bob.cookie, { value: "b" }, "shared-key-01"));
    expect(res.status).toBe(201);
    expect(res.headers.get("idempotent-replay")).toBeNull();
    expect(runs.count).toBe(2);
  });

  it("a malformed key is rejected with 422", async () => {
    const { app, runs } = testApp();
    const { cookie } = await signInAs("idem-bad@example.com");
    for (const key of ["short", "has space in it", "x".repeat(65), "bad!chars#1"]) {
      const res = await req(app, "/api/v1/_idem", post(cookie, { value: "a" }, key));
      expect(res.status).toBe(422);
    }
    expect(runs.count).toBe(0);
  });
});
