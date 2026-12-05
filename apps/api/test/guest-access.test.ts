import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { GUEST_EMAIL_DOMAIN } from "../src/infra/auth/auth.js";
import { req } from "./helpers/request.js";

const ORIGIN = "http://localhost:5173";

/** Open access: a visitor with no account gets a guest session and can use the app. */
describe("guest access without sign-in", () => {
  it("creates a guest session that /api/v1/me accepts", async () => {
    const app = buildApp();
    const signIn = await req(app, "/api/auth/sign-in/anonymous", {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGIN },
      body: "{}",
    });
    expect(signIn.status).toBe(200);
    const cookie = signIn.headers.get("set-cookie");
    expect(cookie).toBeTruthy();

    const me = await req(app, "/api/v1/me", {
      headers: { cookie: (cookie ?? "").split(";")[0] ?? "" },
    });
    expect(me.status).toBe(200);
    const body: { user: { email: string; name: string | null; isGuest?: boolean } } =
      await me.json();
    expect(body.user.isGuest).toBe(true);
    expect(body.user.name).toBeNull();
    expect(body.user.email.endsWith(`@${GUEST_EMAIL_DOMAIN}`)).toBe(true);
  });

  it("refuses a second guest account from a session that is already a guest", async () => {
    const app = buildApp();
    const first = await req(app, "/api/auth/sign-in/anonymous", {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGIN },
      body: "{}",
    });
    const cookie = (first.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
    const second = await req(app, "/api/auth/sign-in/anonymous", {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGIN, cookie },
      body: "{}",
    });
    expect(second.status).toBe(400);
  });
});
