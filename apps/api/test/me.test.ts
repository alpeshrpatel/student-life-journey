import { MeResponseSchema } from "@slj/contracts";
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { expectDbCalls } from "./helpers/db.js";
import { req } from "./helpers/request.js";

const ORIGIN = "http://localhost:5173";

async function signUp(email: string): Promise<string> {
  const res = await req(buildApp(), "/api/auth/sign-up/email", {
    method: "POST",
    headers: { "content-type": "application/json", origin: ORIGIN },
    body: JSON.stringify({ email, password: "password-1234", name: "Alex Rivera" }),
  });
  expect(res.status).toBe(200);
  const cookie = (res.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
  expect(cookie).toContain("session_token=");
  return cookie;
}

describe("GET /api/v1/me", () => {
  it("AC1: a valid session cookie returns the signed-in user", async () => {
    const cookie = await signUp("me-ac1@example.com");
    const res = await req(buildApp(), "/api/v1/me", { headers: { cookie } });
    expect(res.status).toBe(200);
    const body = MeResponseSchema.parse(await res.json());
    expect(body.user.email).toBe("me-ac1@example.com");
    expect(body.user.name).toBe("Alex Rivera");
  });

  it("AC2: no cookie is 401 UNAUTHENTICATED", async () => {
    const res = await req(buildApp(), "/api/v1/me");
    expect(res.status).toBe(401);
    const body: { error: { code: string } } = await res.json();
    expect(body.error.code).toBe("UNAUTHENTICATED");
  });

  it("AC2: a malformed cookie is 401", async () => {
    const res = await req(buildApp(), "/api/v1/me", {
      headers: { cookie: "better-auth.session_token=garbage" },
    });
    expect(res.status).toBe(401);
  });

  it("AC3: a cookie for a deleted session is 401", async () => {
    const cookie = await signUp("me-ac3@example.com");
    await env.DB.prepare(
      "DELETE FROM session WHERE user_id = (SELECT id FROM user WHERE email = ?)",
    )
      .bind("me-ac3@example.com")
      .run();
    const res = await req(buildApp(), "/api/v1/me", { headers: { cookie } });
    expect(res.status).toBe(401);
  });

  it("a session whose user was deleted is 401", async () => {
    const cookie = await signUp("me-gone@example.com");
    await env.DB.prepare("DELETE FROM user WHERE email = ?").bind("me-gone@example.com").run();
    const res = await req(buildApp(), "/api/v1/me", { headers: { cookie } });
    expect(res.status).toBe(401);
  });

  // S-R0-014 set 2 calls; S-R0-025 adds the `onboarded` lookup to /me and allows 3 per route (its AC5).
  it("AC4: uses at most 3 database calls (2 for the session, 1 for onboarded)", async () => {
    const cookie = await signUp("me-ac4@example.com");
    const res = await req(buildApp(), "/api/v1/me", { headers: { cookie } });
    expect(res.status).toBe(200);
    expectDbCalls(res, 3);
  });
});
