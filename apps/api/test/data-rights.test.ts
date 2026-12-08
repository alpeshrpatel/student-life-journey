import { DataExportSchema } from "@slj/contracts";
import { getTableConfig } from "drizzle-orm/sqlite-core";
import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { GUEST_EMAIL_DOMAIN } from "../src/infra/auth/auth.js";
import { createDb } from "../src/infra/db/client.js";
import { DrizzleAuditRepository } from "../src/infra/db/repositories/audit-repository.js";
import * as schema from "../src/infra/db/schema/index.js";
import { hmacHex } from "../src/shared/hash.js";
import { authed, signInAs } from "./helpers/auth.js";
import { expectDbCalls, LEGAL_BODY } from "./helpers/db.js";

const PROFILE = {
  origin: "Chicago",
  destination: "Phoenix",
  arrivalDate: "2099-11-16",
  arrivalTime: "15:40",
  monthlyBudgetMinor: 240000,
  housingStatus: "SEARCHING",
  housingBudgetMinor: 125000,
  transportPrefs: ["PUBLIC_TRANSIT"],
};
const INPUTS = {
  currency: "USD",
  rent: 110000,
  utilities: 9000,
  internet: 5000,
  transportation: 7000,
  laundry: 3000,
  recurringFees: 0,
  deposit: 110000,
  applicationFee: 5000,
  connectivitySetup: 4000,
  furnitureSetup: 30000,
  initialGroceries: 12000,
  transportationSetup: 6000,
};

const call = (cookie: string, method: string, path: string, body?: unknown) =>
  exports.default.fetch(
    `http://example.com${path}`,
    authed(cookie, {
      method,
      headers: { "content-type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );

/** A user with a plan, a housing option, a saved place and one chat message. */
async function seeded(email: string, marker: string) {
  const user = await signInAs(email);
  expect(
    (await call(user.cookie, "PUT", "/api/v1/onboarding", { ...LEGAL_BODY, ...PROFILE })).status,
  ).toBe(200);
  expect(
    (
      await call(user.cookie, "POST", "/api/v1/housing/options", {
        label: `${marker} flat`,
        inputs: INPUTS,
      })
    ).status,
  ).toBe(201);
  expect(
    (
      await call(user.cookie, "POST", "/api/v1/places/saved", {
        provider: "demo",
        externalId: marker,
        name: `${marker} cafe`,
        category: "GROCERY",
        address: "1 Example Way",
        lat: 33.45,
        lng: -112.07,
      })
    ).status,
  ).toBe(201);
  await env.DB.prepare(
    "INSERT INTO conversation (id, user_id, summary, summarized_turns, created_at, updated_at) VALUES (?, ?, NULL, 0, 1, 1)",
  )
    .bind(`conv-${marker}`, user.userId)
    .run();
  await env.DB.prepare(
    "INSERT INTO message (id, conversation_id, role, content, created_at) VALUES (?, ?, 'USER', ?, 1)",
  )
    .bind(`msg-${marker}`, `conv-${marker}`, `${marker} hello`)
    .run();
  return user;
}

const exportOf = (cookie: string) => call(cookie, "POST", "/api/v1/me/export");

/** Every table that has a column pointing at a person. */
function userLinkedTables(): { name: string; column: string }[] {
  const found: { name: string; column: string }[] = [];
  for (const value of Object.values(schema)) {
    const config = (() => {
      try {
        return getTableConfig(value as never);
      } catch {
        return null;
      }
    })();
    if (config === null) continue;
    const col = config.columns.find((c) => c.name === "user_id" || c.name === "subject");
    if (config.name === "user") found.push({ name: "user", column: "id" });
    else if (col !== undefined) found.push({ name: config.name, column: col.name });
  }
  return found;
}

describe("download my data (S-R2-018)", () => {
  it("AC1 + AC7: a seeded user's export parses and holds all of it", async () => {
    const { cookie } = await seeded("export-a@example.com", "alpha");
    const res = await exportOf(cookie);
    expect(res.status).toBe(200);
    expectDbCalls(res, 5);
    expect(res.headers.get("content-disposition")).toMatch(
      /^attachment; filename="landed-data-\d{4}-\d{2}-\d{2}\.json"$/,
    );
    expect(res.headers.get("cache-control")).toContain("no-store");
    const text = await res.text();
    const data = DataExportSchema.parse(JSON.parse(text));
    expect(data.relocation).not.toBeNull();
    expect(data.tasks.length).toBeGreaterThan(0);
    expect(JSON.stringify(data.housingOptions)).toContain("alpha flat");
    expect(JSON.stringify(data.savedPlaces)).toContain("alpha cafe");
    expect(JSON.stringify(data.messages)).toContain("alpha hello");
    expect(data.notes.length).toBeGreaterThan(0);
  });

  it("AC2 (negative): one person's export has none of another person's data", async () => {
    const a = await seeded("export-iso-a@example.com", "isoaaa");
    const b = await seeded("export-iso-b@example.com", "isobbb");
    const text = await (await exportOf(b.cookie)).text();
    expect(text).not.toContain("isoaaa");
    expect(text).not.toContain(a.userId);
    expect(text).toContain("isobbb");
  });

  it("AC4 (negative): the file holds no session token", async () => {
    const { cookie } = await seeded("export-token@example.com", "tok");
    const token = decodeURIComponent(cookie.split("=")[1]?.split(";")[0] ?? "").split(".")[0] ?? "";
    expect(token.length).toBeGreaterThan(10);
    const text = await (await exportOf(cookie)).text();
    expect(text).not.toContain(token);
    expect(text).not.toMatch(/accessToken|refreshToken|"password"/);
  });

  it("AC5: the fourth export in a day is refused", async () => {
    const { cookie } = await signInAs("export-limit@example.com");
    for (let i = 0; i < 3; i += 1) expect((await exportOf(cookie)).status).toBe(200);
    const fourth = await exportOf(cookie);
    expect(fourth.status).toBe(429);
  });

  it("AC3 (negative): an account older than a day must sign in again; a guest does not", async () => {
    const { cookie, userId } = await signInAs("export-old@example.com");
    await env.DB.prepare("UPDATE session SET created_at = ? WHERE user_id = ?")
      .bind(Date.now() - 25 * 60 * 60 * 1000, userId)
      .run();
    const res = await exportOf(cookie);
    expect(res.status).toBe(403);
    const body: { error: { details: { reason: string } } } = await res.json();
    expect(body.error.details.reason).toBe("FRESH_SESSION_REQUIRED");

    const guest = await exports.default.fetch("http://example.com/api/auth/sign-in/anonymous", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "http://localhost:5173" },
      body: "{}",
    });
    const guestCookie = (guest.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
    await env.DB.prepare("UPDATE session SET created_at = ? WHERE token LIKE ?")
      .bind(
        Date.now() - 48 * 60 * 60 * 1000,
        `${decodeURIComponent(guestCookie.split("=")[1] ?? "").split(".")[0]}%`,
      )
      .run();
    const ok = await exportOf(guestCookie);
    expect(ok.status).toBe(200);
    const data = DataExportSchema.parse(await ok.json());
    expect(data.account.isGuest).toBe(true);
    expect(data.account.email).toBeNull();
    expect(JSON.stringify(data)).not.toContain(GUEST_EMAIL_DOMAIN);
  });

  it("AC6: every table that points at a person is exported, deleted or explained", () => {
    const EXPORTED = new Set([
      "profile",
      "relocation_profile",
      "plan",
      "past_plan",
      "task",
      "housing_option",
      "saved_place",
      "conversation",
      "feedback",
      "notification",
    ]);
    const NOT_EXPORTED = new Map([
      ["session", "sign-in record, holds no content the person entered"],
      ["account", "sign-in provider link with tokens"],
      ["usage_counter", "daily counters"],
      ["idempotency_key", "request replay cache, 24 hours"],
      ["outbox_event", "internal delivery queue"],
      ["ai_call", "model-call metadata without content"],
      ["reminder_scan", "which day the reminder job last looked at the person"],
      ["user", "the account itself (shown in `account`)"],
    ]);
    const tables = userLinkedTables().map((t) => t.name);
    expect(tables.length).toBeGreaterThan(10);
    for (const name of tables) {
      expect(EXPORTED.has(name) || NOT_EXPORTED.has(name), `${name} needs export handling`).toBe(
        true,
      );
    }
  });
});

describe("delete my account (S-R2-019)", () => {
  it("AC4 (negative): a missing or wrong confirmation changes nothing", async () => {
    const { cookie, userId } = await seeded("del-confirm@example.com", "keepme");
    for (const body of [{}, { confirm: "delete" }, { confirm: "yes" }]) {
      const res = await call(cookie, "DELETE", "/api/v1/me", body);
      expect(res.status).toBe(422);
    }
    const left = await env.DB.prepare("SELECT COUNT(*) AS n FROM user WHERE id = ?")
      .bind(userId)
      .first<{ n: number }>();
    expect(left?.n).toBe(1);
  });

  it("AC1 + AC2 + AC5 + AC7: removes every row, leaves a hashed audit entry, ends the session", async () => {
    const other = await seeded("del-other@example.com", "bystander");
    const { cookie, userId } = await seeded("del-me@example.com", "gone");
    const before = userLinkedTables();
    expect(before.length).toBeGreaterThan(10);

    const res = await call(cookie, "DELETE", "/api/v1/me", { confirm: "DELETE" });
    expect(res.status).toBe(204);
    expectDbCalls(res, 4);
    expect(res.headers.getSetCookie().join(";")).toMatch(/Max-Age=0/);

    for (const { name, column } of before) {
      const left = await env.DB.prepare(`SELECT COUNT(*) AS n FROM "${name}" WHERE "${column}" = ?`)
        .bind(userId)
        .first<{ n: number }>();
      expect(left?.n, `${name} should hold no rows for the deleted person`).toBe(0);
    }
    const messages = await env.DB.prepare("SELECT COUNT(*) AS n FROM message WHERE id = ?")
      .bind("msg-gone")
      .first<{ n: number }>();
    expect(messages?.n).toBe(0);

    // the audit entry is keyed by a hash and holds no id or email
    const ref = await hmacHex("dev-only-secret-not-for-production-0000", `audit:${userId}`);
    const entries = await new DrizzleAuditRepository(createDb(env.DB)).listByRef(ref, 10);
    expect(entries.filter((e) => e.action === "account_deleted")).toHaveLength(1);
    const dump = JSON.stringify(entries);
    expect(dump).not.toContain(userId);
    expect(dump).not.toContain("del-me@example.com");

    // the old cookie no longer works
    expect((await call(cookie, "GET", "/api/v1/me")).status).toBe(401);
    expect((await exportOf(cookie)).status).toBe(401);

    // another person's data is untouched
    const kept = DataExportSchema.parse(await (await exportOf(other.cookie)).json());
    expect(JSON.stringify(kept)).toContain("bystander");
  });

  it("AC4 (negative): an account older than a day must sign in again first", async () => {
    const { cookie, userId } = await signInAs("del-old@example.com");
    await env.DB.prepare("UPDATE session SET created_at = ? WHERE user_id = ?")
      .bind(Date.now() - 25 * 60 * 60 * 1000, userId)
      .run();
    expect((await call(cookie, "DELETE", "/api/v1/me", { confirm: "DELETE" })).status).toBe(403);
    const left = await env.DB.prepare("SELECT COUNT(*) AS n FROM user WHERE id = ?")
      .bind(userId)
      .first<{ n: number }>();
    expect(left?.n).toBe(1);
  });
});

describe("audit log (S-R2-022)", () => {
  const entries = async (userId: string) => {
    const ref = await hmacHex("dev-only-secret-not-for-production-0000", `audit:${userId}`);
    return new DrizzleAuditRepository(createDb(env.DB)).listByRef(ref, 50);
  };

  it("AC1 + AC5: a sign-in writes one entry keyed by a stable hash that is not the user id", async () => {
    const a = await signInAs("audit-a@example.com");
    const b = await signInAs("audit-b@example.com");
    const ea = await entries(a.userId);
    expect(ea.filter((e) => e.action === "sign_in").length).toBeGreaterThanOrEqual(1);
    expect(ea[0]?.userRef).not.toBe(a.userId);
    expect(ea[0]?.userRef).toBe(
      await hmacHex("dev-only-secret-not-for-production-0000", `audit:${a.userId}`),
    );
    expect((await entries(b.userId))[0]?.userRef).not.toBe(ea[0]?.userRef);
  });

  it("AC2: changing consent writes an entry; an unrelated change writes none", async () => {
    const { cookie, userId } = await signInAs("audit-consent@example.com");
    const count = async () =>
      (await entries(userId)).filter((e) => e.action === "consent_changed").length;
    expect(await count()).toBe(0);
    expect((await call(cookie, "PATCH", "/api/v1/me", { units: "imperial" })).status).toBe(200);
    expect(await count()).toBe(0);
    expect(
      (await call(cookie, "PATCH", "/api/v1/me", { analyticsConsent: "granted" })).status,
    ).toBe(200);
    const list = (await entries(userId)).filter((e) => e.action === "consent_changed");
    expect(list).toHaveLength(1);
    expect(list[0]?.meta).toEqual({ analyticsConsent: "granted" });
    await call(cookie, "PATCH", "/api/v1/me", { analyticsConsent: "granted" });
    expect(await count()).toBe(1);
  });

  it("AC3 + AC4 (negative): rows hold no email or user id, and the repository is append-only", async () => {
    const { userId } = await signInAs("audit-clean@example.com");
    const dump = JSON.stringify(await entries(userId));
    expect(dump).not.toContain("audit-clean@example.com");
    expect(dump).not.toContain(userId);
    const methods = Object.getOwnPropertyNames(DrizzleAuditRepository.prototype);
    expect(methods.filter((m) => /update|delete|remove/i.test(m))).toEqual([]);
  });
});
