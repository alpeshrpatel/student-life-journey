import { DataExportSchema, FeedbackResponseSchema } from "@slj/contracts";
import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { containsCardNumber } from "../src/shared/card-number.js";
import { authed, signInAs } from "./helpers/auth.js";

const send = (cookie: string, body: unknown, headers: Record<string, string> = {}) =>
  exports.default.fetch(
    "http://example.com/api/v1/feedback",
    authed(cookie, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
    }),
  );

const rowsFor = async (userId: string) =>
  (
    await env.DB.prepare(
      "SELECT kind, message, screen, platform, app_version FROM feedback WHERE user_id = ?",
    )
      .bind(userId)
      .all<{
        kind: string;
        message: string;
        screen: string | null;
        platform: string;
        app_version: string;
      }>()
  ).results;

describe("in-app feedback (S-R2-059)", () => {
  it("AC1: a problem report is stored with the person, the kind and the screen", async () => {
    const { cookie, userId } = await signInAs("fb-ok@example.com");
    const res = await send(
      cookie,
      { kind: "problem", message: "The tasks list is empty", screen: "/tasks" },
      { "x-client-version": "1.2.3" },
    );
    expect(res.status).toBe(201);
    FeedbackResponseSchema.parse(await res.json());
    expect(await rowsFor(userId)).toEqual([
      {
        kind: "problem",
        message: "The tasks list is empty",
        screen: "/tasks",
        platform: "web",
        app_version: "1.2.3",
      },
    ]);
  });

  it("a repeated idempotency key stores one message", async () => {
    const { cookie, userId } = await signInAs("fb-idem@example.com");
    const body = { kind: "idea", message: "Add a packing list" };
    const headers = { "idempotency-key": "feedback-key-0001" };
    const a = await send(cookie, body, headers);
    const b = await send(cookie, body, headers);
    expect(a.status).toBe(201);
    expect(b.status).toBe(201);
    expect(await rowsFor(userId)).toHaveLength(1);
  });

  it("AC3: feedback is in the data file and goes with the account", async () => {
    const { cookie, userId } = await signInAs("fb-export@example.com");
    await send(cookie, { kind: "praise", message: "Loved the plan" });
    const exported = await exports.default.fetch(
      "http://example.com/api/v1/me/export",
      authed(cookie, { method: "POST" }),
    );
    expect(exported.status).toBe(200);
    expect(DataExportSchema.parse(await exported.json()).feedback).toHaveLength(1);
    const del = await exports.default.fetch(
      "http://example.com/api/v1/me",
      authed(cookie, {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ confirm: "DELETE" }),
      }),
    );
    expect(del.status).toBe(204);
    expect(await rowsFor(userId)).toEqual([]);
  });

  it("AC4 (negative): the eleventh message in a day is refused", async () => {
    const { cookie, userId } = await signInAs("fb-limit@example.com");
    for (let i = 0; i < 10; i += 1) {
      expect(
        (await send(cookie, { kind: "idea", message: `Idea number ${String(i)}` })).status,
      ).toBe(201);
    }
    expect((await send(cookie, { kind: "idea", message: "One more idea" })).status).toBe(429);
    expect(await rowsFor(userId)).toHaveLength(10);
  });

  it("AC5 (negative): two characters or 1,001 characters is a 422", async () => {
    const { cookie, userId } = await signInAs("fb-size@example.com");
    expect((await send(cookie, { kind: "idea", message: "ab" })).status).toBe(422);
    expect((await send(cookie, { kind: "idea", message: "x".repeat(1001) })).status).toBe(422);
    expect((await send(cookie, { kind: "idea", message: "x".repeat(1000) })).status).toBe(201);
    expect(await rowsFor(userId)).toHaveLength(1);
  });

  it("AC6 (negative): a card number is refused and nothing is stored", async () => {
    const { cookie, userId } = await signInAs("fb-card@example.com");
    const res = await send(cookie, {
      kind: "problem",
      message: "It failed, my card is 4242 4242 4242 4242 ok?",
    });
    expect(res.status).toBe(422);
    const body: { error: { message: string } } = await res.json();
    expect(body.error.message).toBe("Please remove card numbers before sending.");
    expect(await rowsFor(userId)).toEqual([]);
  });

  it("signed-out callers get 401", async () => {
    const res = await exports.default.fetch("http://example.com/api/v1/feedback", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "http://localhost:5173" },
      body: JSON.stringify({ kind: "idea", message: "Hello there" }),
    });
    expect(res.status).toBe(401);
  });
});

describe("card number check", () => {
  it("finds real-looking card numbers but not phone numbers, dates or order ids", () => {
    expect(containsCardNumber("pay with 4242424242424242")).toBe(true);
    expect(containsCardNumber("4242-4242-4242-4242")).toBe(true);
    expect(containsCardNumber("call +1 416 555 0199 or 647 555 0100")).toBe(false);
    expect(containsCardNumber("ticket 2026-12-06 order 1234567890123")).toBe(false);
    expect(containsCardNumber("no digits here")).toBe(false);
  });
});
