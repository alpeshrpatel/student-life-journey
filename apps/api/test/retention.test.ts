import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { buildContainer } from "../src/composition/container.js";
import { RETENTION_BATCH, runRetention } from "../src/cron/retention.js";
import { aUser } from "./helpers/db.js";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 6, 3, 0);
const ctx = { waitUntil: () => undefined, passThroughOnException: () => undefined } as never;

const container = () => buildContainer(env, ctx, { clock: { now: () => NOW } });
const count = async (sql: string, ...binds: unknown[]) =>
  (
    await env.DB.prepare(sql)
      .bind(...binds)
      .first<{ n: number }>()
  )?.n ?? 0;

async function conversationFor(userId: string): Promise<string> {
  const id = `conv-${userId}`;
  await env.DB.prepare(
    "INSERT INTO conversation (id, user_id, summary, summarized_turns, created_at, updated_at) VALUES (?, ?, 'a summary', 0, 1, 1)",
  )
    .bind(id, userId)
    .run();
  return id;
}
const addMessage = (conv: string, id: string, createdAt: number) =>
  env.DB.prepare(
    "INSERT INTO message (id, conversation_id, role, content, created_at) VALUES (?, ?, 'USER', 'hi', ?)",
  )
    .bind(id, conv, createdAt)
    .run();

describe("retention purge (S-R2-021)", () => {
  it("AC1 + AC2: a message just past 90 days goes, one just inside stays", async () => {
    const userId = await aUser(env.DB);
    const conv = await conversationFor(userId);
    await addMessage(conv, "m-old", NOW - 90 * DAY - 1000);
    await addMessage(conv, "m-new", NOW - 90 * DAY + 60_000);
    await runRetention(container(), NOW);
    expect(await count("SELECT COUNT(*) AS n FROM message WHERE id = 'm-old'")).toBe(0);
    expect(await count("SELECT COUNT(*) AS n FROM message WHERE id = 'm-new'")).toBe(1);
    // the conversation still has a message, so its summary stays
    expect(
      await count(
        "SELECT COUNT(*) AS n FROM conversation WHERE id = ? AND summary IS NOT NULL",
        conv,
      ),
    ).toBe(1);
  });

  it("clears the summary of a conversation left without messages", async () => {
    const userId = await aUser(env.DB);
    const conv = await conversationFor(userId);
    await addMessage(conv, "m-only-old", NOW - 120 * DAY);
    await runRetention(container(), NOW);
    expect(
      await count("SELECT COUNT(*) AS n FROM conversation WHERE id = ? AND summary IS NULL", conv),
    ).toBe(1);
  });

  it("AC2: every other rule deletes just outside its window and keeps just inside", async () => {
    const userId = await aUser(env.DB);
    const outbox = (id: string, status: string, createdAt: number) =>
      env.DB.prepare(
        "INSERT INTO outbox_event (id, type, payload, user_id, status, attempts, available_at, created_at) VALUES (?, 'X', '{}', ?, ?, 0, 0, ?)",
      )
        .bind(id, userId, status, createdAt)
        .run();
    await outbox("ob-failed-old", "FAILED", NOW - 30 * DAY - 1000);
    await outbox("ob-failed-new", "FAILED", NOW - 30 * DAY + 60_000);
    await outbox("ob-pending-old", "PENDING", NOW - 200 * DAY);
    const place = (cell: string, expiresAt: number) =>
      env.DB.prepare(
        "INSERT INTO place_cache (provider, category, cell, payload, fetched_at, expires_at) VALUES ('demo', 'GROCERY', ?, '[]', 1, ?)",
      )
        .bind(cell, expiresAt)
        .run();
    await place("c-old", NOW - 1000);
    await place("c-new", NOW + 60_000);
    const geo = (key: string, expiresAt: number) =>
      env.DB.prepare(
        "INSERT INTO geocode_cache (key, payload, fetched_at, expires_at) VALUES (?, '[]', 1, ?)",
      )
        .bind(key, expiresAt)
        .run();
    await geo("g-old", NOW - 1000);
    await geo("g-new", NOW + 60_000);
    const audit = (id: string, createdAt: number) =>
      env.DB.prepare(
        "INSERT INTO audit_log (id, user_ref, action, meta, created_at) VALUES (?, 'ref', 'sign_in', '{}', ?)",
      )
        .bind(id, createdAt)
        .run();
    await audit("a-old", NOW - 365 * DAY - 1000);
    await audit("a-new", NOW - 365 * DAY + 60_000);

    await runRetention(container(), NOW);

    const has = async (table: string, col: string, id: string) =>
      (await count(`SELECT COUNT(*) AS n FROM ${table} WHERE ${col} = ?`, id)) === 1;
    expect(await has("outbox_event", "id", "ob-failed-old")).toBe(false);
    expect(await has("outbox_event", "id", "ob-failed-new")).toBe(true);
    expect(await has("outbox_event", "id", "ob-pending-old")).toBe(true);
    expect(await has("place_cache", "cell", "c-old")).toBe(false);
    expect(await has("place_cache", "cell", "c-new")).toBe(true);
    expect(await has("geocode_cache", "key", "g-old")).toBe(false);
    expect(await has("geocode_cache", "key", "g-new")).toBe(true);
    expect(await has("audit_log", "id", "a-old")).toBe(false);
    expect(await has("audit_log", "id", "a-new")).toBe(true);
  });

  it("AC3: 1,200 expired cache rows go 500 per run", async () => {
    await env.DB.prepare("DELETE FROM geocode_cache").run();
    const statements = Array.from({ length: 1200 }, (_, i) =>
      env.DB.prepare(
        "INSERT INTO geocode_cache (key, payload, fetched_at, expires_at) VALUES (?, '[]', 1, ?)",
      ).bind(`bulk-${String(i)}`, NOW - 1000),
    );
    for (let i = 0; i < statements.length; i += 100)
      await env.DB.batch(statements.slice(i, i + 100));
    const left = () => count("SELECT COUNT(*) AS n FROM geocode_cache");
    await runRetention(container(), NOW);
    expect(await left()).toBe(1200 - RETENTION_BATCH);
    await runRetention(container(), NOW);
    expect(await left()).toBe(1200 - 2 * RETENTION_BATCH);
  });

  it("AC4: one database call for all rules and one result per rule", async () => {
    const c = container();
    const before = c.dbCalls();
    const results = await runRetention(c, NOW);
    expect(c.dbCalls() - before).toBe(1);
    expect(results.map((r) => r.name)).toEqual(
      expect.arrayContaining([
        "messages_90d",
        "audit_12m",
        "guests_inactive",
        "sessions_expired_90d",
      ]),
    );
  });

  it("guests: removed 90 days after their last session expired, with everything they own", async () => {
    const guest = async (id: string, sessionExpiresAt: number | null) => {
      await env.DB.prepare(
        "INSERT INTO user (id, name, email, email_verified, is_anonymous, created_at, updated_at) VALUES (?, 'Anonymous', ?, 0, 1, 1, 1)",
      )
        .bind(id, `${id}@guest.landed.invalid`)
        .run();
      if (sessionExpiresAt !== null) {
        await env.DB.prepare(
          "INSERT INTO session (id, expires_at, token, created_at, updated_at, user_id) VALUES (?, ?, ?, 1, 1, ?)",
        )
          .bind(`s-${id}`, sessionExpiresAt, `t-${id}`, id)
          .run();
      }
      await env.DB.prepare(
        "INSERT INTO profile (user_id, locale, currency, units, analytics_consent, created_at, updated_at) VALUES (?, 'en', 'USD', 'metric', 'unset', 1, 1)",
      )
        .bind(id)
        .run();
    };
    await guest("g-abandoned", NOW - 91 * DAY);
    await guest("g-recent", NOW - 89 * DAY);
    await guest("g-active", NOW + 10 * DAY);
    const account = await aUser(env.DB);
    await env.DB.prepare(
      "INSERT INTO profile (user_id, locale, currency, units, analytics_consent, created_at, updated_at) VALUES (?, 'en', 'USD', 'metric', 'unset', 1, 1)",
    )
      .bind(account)
      .run();

    await runRetention(container(), NOW);

    const userCount = (id: string) => count("SELECT COUNT(*) AS n FROM user WHERE id = ?", id);
    expect(await userCount("g-abandoned")).toBe(0);
    expect(await count("SELECT COUNT(*) AS n FROM profile WHERE user_id = 'g-abandoned'")).toBe(0);
    expect(await userCount("g-recent")).toBe(1);
    expect(await userCount("g-active")).toBe(1);
    // AC5: a real account with no session is never purged, and its data stays
    expect(await userCount(account)).toBe(1);
    expect(await count("SELECT COUNT(*) AS n FROM profile WHERE user_id = ?", account)).toBe(1);
  });

  it("AC5 (negative): core data of a live person, however old, is never deleted", async () => {
    const userId = await aUser(env.DB);
    await env.DB.prepare(
      "INSERT INTO housing_option (id, user_id, label, inputs, risk_flags, input_source, monthly_total_minor, move_in_total_minor, verdict, created_at, updated_at) VALUES ('h-keep', ?, 'Old flat', '{}', '[]', 'MANUAL', 1, 1, 'UNKNOWN', 1, 1)",
    )
      .bind(userId)
      .run();
    await env.DB.prepare(
      "INSERT INTO saved_place (id, user_id, provider, external_id, name, category, address, lat, lng, saved_at) VALUES ('p-keep', ?, 'demo', 'x', 'Cafe', 'GROCERY', 'A', 1, 1, 1)",
    )
      .bind(userId)
      .run();
    await runRetention(container(), NOW);
    expect(await count("SELECT COUNT(*) AS n FROM housing_option WHERE id = 'h-keep'")).toBe(1);
    expect(await count("SELECT COUNT(*) AS n FROM saved_place WHERE id = 'p-keep'")).toBe(1);
    expect(await count("SELECT COUNT(*) AS n FROM user WHERE id = ?", userId)).toBe(1);
  });
});
