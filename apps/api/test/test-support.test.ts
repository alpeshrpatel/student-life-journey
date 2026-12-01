import { MeResponseSchema } from "@slj/contracts";
import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { authed, signInAs, TEST_SUPPORT_TOKEN } from "./helpers/auth.js";
import { req } from "./helpers/request.js";

const post = (body: unknown, token: string | null = TEST_SUPPORT_TOKEN): RequestInit => ({
  method: "POST",
  headers: {
    "content-type": "application/json",
    ...(token === null ? {} : { "x-test-support-token": token }),
  },
  body: JSON.stringify(body),
});

describe("POST /api/test/session", () => {
  it("AC1: sets a session cookie that /me accepts", async () => {
    const { cookie, userId } = await signInAs("a@example.com");
    const res = await exports.default.fetch("http://example.com/api/v1/me", authed(cookie));
    expect(res.status).toBe(200);
    const body = MeResponseSchema.parse(await res.json());
    expect(body.user.email).toBe("a@example.com");
    expect(body.user.id).toBe(userId);
  });

  it("AC2: the same email twice signs in without a duplicate user", async () => {
    const first = await signInAs("twice@example.com");
    const second = await signInAs("twice@example.com");
    expect(second.userId).toBe(first.userId);
    const { results } = await env.DB.prepare("SELECT id FROM user WHERE email = ?")
      .bind("twice@example.com")
      .all();
    expect(results).toHaveLength(1);
  });

  it("AC3: a wrong token is 403", async () => {
    const res = await exports.default.fetch(
      "http://example.com/api/test/session",
      post({ email: "x@example.com" }, "wrong-token"),
    );
    expect(res.status).toBe(403);
  });

  it("a missing token is 403", async () => {
    const res = await exports.default.fetch(
      "http://example.com/api/test/session",
      post({ email: "x@example.com" }, null),
    );
    expect(res.status).toBe(403);
  });

  it("an invalid email is 422", async () => {
    const res = await exports.default.fetch(
      "http://example.com/api/test/session",
      post({ email: "not-an-email" }),
    );
    expect(res.status).toBe(422);
  });

  it.each(["production", "preview"])("AC4: %s answers 404", async (environment) => {
    const res = await req(buildApp(), "/api/test/session", post({ email: "p@example.com" }), {
      ENVIRONMENT: environment,
      APP_BASE_URL: "https://app.example.com",
      BETTER_AUTH_SECRET: "a-production-secret-that-is-long-enough-000",
      GOOGLE_CLIENT_ID: "id",
      GOOGLE_CLIENT_SECRET: "secret",
      TEST_SUPPORT_TOKEN: "",
    });
    expect(res.status).toBe(404);
  });
});
