import { TaskListResponseSchema } from "@slj/contracts";
import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { createDb } from "../src/infra/db/client.js";
import { DrizzleAuditRepository } from "../src/infra/db/repositories/audit-repository.js";
import { hmacHex } from "../src/shared/hash.js";
import { LEGAL_BODY } from "./helpers/db.js";

const ORIGIN = "http://localhost:5173";
const post = (path: string, body: unknown, cookie = "") =>
  exports.default.fetch(`http://example.com${path}`, {
    method: path.startsWith("/api/auth") ? "POST" : "PUT",
    headers: { "content-type": "application/json", origin: ORIGIN, ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  });
const cookieOf = (res: Response) =>
  res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0] ?? "")
    .filter((c) => c.includes("session_token"))
    .join("; ");
const tasksOf = async (cookie: string) =>
  TaskListResponseSchema.parse(
    await (
      await exports.default.fetch("http://example.com/api/v1/tasks", {
        headers: { cookie, origin: ORIGIN },
      })
    ).json(),
  ).tasks;

async function guestWithPlan(): Promise<{ cookie: string; userId: string }> {
  const start = await post("/api/auth/sign-in/anonymous", {});
  expect(start.status).toBe(200);
  const cookie = cookieOf(start);
  const me: { user: { id: string } } = await (
    await exports.default.fetch("http://example.com/api/v1/me", {
      headers: { cookie, origin: ORIGIN },
    })
  ).json();
  const onboard = await post(
    "/api/v1/onboarding",
    {
      ...LEGAL_BODY,
      origin: "Delhi, India",
      destination: "Toronto, Canada",
      arrivalDate: "2099-04-20",
      monthlyBudgetMinor: null,
      housingStatus: "SEARCHING",
      housingBudgetMinor: null,
      transportPrefs: ["PUBLIC_TRANSIT"],
    },
    cookie,
  );
  expect(onboard.status).toBe(200);
  return { cookie, userId: me.user.id };
}

describe("save my plan: a guest signs in to a real account", () => {
  it("the account opens with the guest's plan, and the move is audited", async () => {
    const guest = await guestWithPlan();
    const before = await tasksOf(guest.cookie);
    expect(before.length).toBeGreaterThan(10);

    const signUp = await post(
      "/api/auth/sign-up/email",
      { email: "saved-plan@example.com", password: "password-1234", name: "Saver" },
      guest.cookie,
    );
    expect(signUp.status).toBe(200);
    const accountCookie = cookieOf(signUp);
    const after = await tasksOf(accountCookie);
    expect(after.map((t) => t.title).sort()).toEqual(before.map((t) => t.title).sort());

    const account = await env.DB.prepare("SELECT id FROM user WHERE email = ?")
      .bind("saved-plan@example.com")
      .first<{ id: string }>();
    const ref = await hmacHex(
      "dev-only-secret-not-for-production-0000",
      `audit:${account?.id ?? ""}`,
    );
    const entries = await new DrizzleAuditRepository(createDb(env.DB)).listByRef(ref, 20);
    expect(entries.find((e) => e.action === "account_linked")?.meta).toEqual({
      from: "guest",
      moved: true,
    });
  });

  it("the guest's rows now belong to the account, not both", async () => {
    const guest = await guestWithPlan();
    await post(
      "/api/auth/sign-up/email",
      { email: "owner-moves@example.com", password: "password-1234", name: "Owner" },
      guest.cookie,
    );
    const left = await env.DB.prepare("SELECT COUNT(*) AS n FROM task WHERE user_id = ?")
      .bind(guest.userId)
      .first<{ n: number }>();
    expect(left?.n).toBe(0);
  });

  it("an account that already has a plan keeps it; the guest's plan is not merged in", async () => {
    // an existing account with its own plan
    const first = await post("/api/auth/sign-up/email", {
      email: "has-plan@example.com",
      password: "password-1234",
      name: "Has Plan",
    });
    const accountCookie = cookieOf(first);
    await post(
      "/api/v1/onboarding",
      {
        ...LEGAL_BODY,
        origin: "Lagos, Nigeria",
        destination: "London, United Kingdom",
        arrivalDate: "2099-09-01",
        monthlyBudgetMinor: null,
        housingStatus: "SECURED",
        housingBudgetMinor: null,
        transportPrefs: ["WALKING"],
      },
      accountCookie,
    );
    const ownTitles = (await tasksOf(accountCookie)).map((t) => t.title).sort();

    // a guest with a different plan signs in to that account
    const guest = await guestWithPlan();
    const signIn = await post(
      "/api/auth/sign-in/email",
      { email: "has-plan@example.com", password: "password-1234" },
      guest.cookie,
    );
    expect(signIn.status).toBe(200);
    const again = (await tasksOf(cookieOf(signIn))).map((t) => t.title).sort();
    expect(again).toEqual(ownTitles);
    // the guest's rows stay with the guest until the retention job removes them
    const kept = await env.DB.prepare("SELECT COUNT(*) AS n FROM task WHERE user_id = ?")
      .bind(guest.userId)
      .first<{ n: number }>();
    expect(kept?.n).toBeGreaterThan(0);
  });
});

describe("GET /api/v1/config sign-in methods", () => {
  it("says whether Google is switched on (off in tests, which have no keys)", async () => {
    const res = await exports.default.fetch("http://example.com/api/v1/config");
    const body: { signIn: { google: boolean } } = await res.json();
    expect(body.signIn).toEqual({ google: false });
  });
});
