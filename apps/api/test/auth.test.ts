import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { parseEnv } from "../src/config/env.js";
import { createAuth } from "../src/infra/auth/auth.js";
import { createDb } from "../src/infra/db/client.js";
import { env } from "cloudflare:workers";
import { req } from "./helpers/request.js";

const ORIGIN = "http://localhost:5173";
const GOOGLE = {
  GOOGLE_CLIENT_ID: "test-client-id.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "test-secret",
};
const PRODUCTION = {
  ENVIRONMENT: "production",
  APP_BASE_URL: "https://app.example.com",
  BETTER_AUTH_SECRET: "a-production-secret-that-is-long-enough-000",
  TEST_SUPPORT_TOKEN: "",
  ...GOOGLE,
};

const json = (body: unknown, origin = ORIGIN): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json", origin },
  body: JSON.stringify(body),
});

describe("Better Auth mounted at /api/auth", () => {
  it("AC1: Google sign-in returns an accounts.google.com URL with the configured client ID", async () => {
    const res = await req(
      buildApp(),
      "/api/auth/sign-in/social",
      json({ provider: "google", callbackURL: "/" }),
      GOOGLE,
    );
    expect(res.status).toBe(200);
    const body: { url: string } = await res.json();
    const url = new URL(body.url);
    expect(url.hostname).toBe("accounts.google.com");
    expect(url.searchParams.get("client_id")).toBe(GOOGLE.GOOGLE_CLIENT_ID);
  });

  it("AC2: get-session without a cookie is 200 with a signed-out body", async () => {
    const res = await req(buildApp(), "/api/auth/get-session");
    expect(res.status).toBe(200);
    expect(await res.json()).toBeNull();
  });

  it("AC3: email and password sign-up is rejected in production", async () => {
    const auth = createAuth(parseEnv({ ...PRODUCTION, FLAGS: "{}" }), createDb(env.DB));
    const res = await auth.handler(
      new Request(
        "https://app.example.com/api/auth/sign-up/email",
        json(
          { email: "prod@example.com", password: "password-1234", name: "P" },
          PRODUCTION.APP_BASE_URL,
        ),
      ),
    );
    expect(res.status).toBeGreaterThanOrEqual(400);
    const { results } = await env.DB.prepare("SELECT id FROM user WHERE email = ?")
      .bind("prod@example.com")
      .all();
    expect(results).toHaveLength(0);
  });

  it("AC4: sign-in/social from an untrusted Origin is rejected", async () => {
    // Better Auth validates the Origin of cookie-bearing requests (the CSRF case).
    const res = await req(
      buildApp(),
      "/api/auth/sign-in/social",
      {
        ...json({ provider: "google", callbackURL: "/" }, "https://evil.example.com"),
        headers: {
          "content-type": "application/json",
          origin: "https://evil.example.com",
          cookie: "better-auth.session_token=anything",
        },
      },
      GOOGLE,
    );
    expect(res.status).toBe(403);
  });

  it("AC4: a callbackURL on an untrusted origin is rejected", async () => {
    const res = await req(
      buildApp(),
      "/api/auth/sign-in/social",
      json({ provider: "google", callbackURL: "https://evil.example.com/" }),
      GOOGLE,
    );
    expect(res.status).toBe(403);
  });

  it("sign-up by email works in test and sets a session cookie", async () => {
    const res = await req(
      buildApp(),
      "/api/auth/sign-up/email",
      json({ email: "new-user@example.com", password: "password-1234", name: "New User" }),
    );
    expect(res.status).toBe(200);
    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/session_token=/);
    expect(cookie.toLowerCase()).toContain("httponly");
    expect(cookie.toLowerCase()).toContain("samesite=lax");
  });
});
