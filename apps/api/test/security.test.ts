import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { authed, signInAs } from "./helpers/auth.js";

import { LEGAL_BODY } from "./helpers/db.js";
const APP_ORIGIN = "http://localhost:5173";
const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; worker-src 'self'; manifest-src 'self'; connect-src 'self' https://*.ingest.sentry.io https://*.ingest.de.sentry.io; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://accounts.google.com";

const BODY = {
  origin: "Chicago",
  destination: "Phoenix",
  arrivalDate: "2026-11-16",
  monthlyBudgetMinor: 240000,
  housingStatus: "SECURED",
  housingBudgetMinor: null,
};

const call = (path: string, init?: RequestInit) =>
  exports.default.fetch(`http://example.com${path}`, init);

/** Built by hand (not with `authed`) so a missing `Origin` stays missing. */
const putOnboarding = (cookie: string, origin?: string) =>
  call("/api/v1/onboarding", {
    method: "PUT",
    headers: {
      "content-type": "application/json",
      cookie,
      ...(origin === undefined ? {} : { origin }),
    },
    body: JSON.stringify({ ...LEGAL_BODY, ...BODY }),
  });

async function profileCount(userId: string): Promise<number> {
  const row = await env.DB.prepare("SELECT count(*) AS n FROM relocation_profile WHERE user_id = ?")
    .bind(userId)
    .first<{ n: number }>();
  return row?.n ?? 0;
}

describe("security headers", () => {
  it.each(["/api/v1/health", "/api/v1/nope", "/api/auth/get-session"])(
    "AC1: %s carries the five headers with exact values",
    async (path) => {
      const res = await call(path);
      expect(res.headers.get("content-security-policy")).toBe(CSP);
      expect(res.headers.get("x-content-type-options")).toBe("nosniff");
      expect(res.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
      expect(res.headers.get("permissions-policy")).toBe(
        "camera=(), microphone=(), geolocation=()",
      );
      expect(res.headers.get("cache-control")).toBe("private, no-store");
    },
  );

  it("an error response (401) also carries them", async () => {
    const res = await call("/api/v1/me");
    expect(res.status).toBe(401);
    expect(res.headers.get("content-security-policy")).toBe(CSP);
  });
});

describe("origin check on cookie-authenticated writes", () => {
  it("AC2: a cross-site Origin is 403 FORBIDDEN and writes nothing", async () => {
    const { cookie, userId } = await signInAs("csrf-evil@example.com");
    const res = await putOnboarding(cookie, "https://evil.example");
    expect(res.status).toBe(403);
    const body: { error: { code: string } } = await res.json();
    expect(body.error.code).toBe("FORBIDDEN");
    expect(await profileCount(userId)).toBe(0);
  });

  it.each([["null"], [undefined]])(
    "a cookie-bearing write with Origin %s is blocked",
    async (origin) => {
      const { cookie, userId } = await signInAs(`csrf-${String(origin)}@example.com`);
      const res = await putOnboarding(cookie, origin);
      expect(res.status).toBe(403);
      expect(await profileCount(userId)).toBe(0);
    },
  );

  it("AC3: the same request from APP_BASE_URL succeeds", async () => {
    const { cookie, userId } = await signInAs("csrf-ok@example.com");
    const res = await putOnboarding(cookie, APP_ORIGIN);
    expect(res.status).toBe(200);
    expect(await profileCount(userId)).toBe(1);
  });

  it("GET is not origin-checked", async () => {
    const { cookie } = await signInAs("csrf-get@example.com");
    const res = await call(
      "/api/v1/me",
      authed(cookie, { headers: { origin: "https://evil.example" } }),
    );
    expect(res.status).toBe(200);
  });

  it("a write without a cookie is not origin-checked (it fails auth instead)", async () => {
    const res = await call("/api/v1/onboarding", {
      method: "PUT",
      headers: { "content-type": "application/json", origin: "https://evil.example" },
      body: JSON.stringify({ ...LEGAL_BODY, ...BODY }),
    });
    expect(res.status).toBe(401);
  });
});
