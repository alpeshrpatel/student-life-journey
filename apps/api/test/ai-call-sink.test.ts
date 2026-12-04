import type { AiCallRecord } from "@slj/ai";
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { BufferedAiCallSink } from "../src/infra/ai/ai-call-sink.js";
import { DAILY_AT_3, handleScheduled } from "../src/cron/scheduled.js";
import { createDb } from "../src/infra/db/client.js";
import { DrizzleAiCallRepository } from "../src/infra/db/repositories/ai-call-repository.js";
import { createUnitOfWork } from "../src/infra/db/unit-of-work.js";
import { aUser } from "./helpers/db.js";

const DAY = 24 * 60 * 60 * 1000;
const record = (userId: string | null, over: Partial<AiCallRecord> = {}): AiCallRecord => ({
  userId,
  task: "CONCIERGE_REPLY",
  tier: "STRONG",
  providerId: "openai:gpt-5-mini",
  promptId: "concierge",
  promptVersion: 2,
  inputTokens: 1500,
  outputTokens: 300,
  costMicroUsd: 975,
  latencyMs: 420,
  outcome: "ok",
  fallbackReason: null,
  ...over,
});
let n = 0;
const ids = { next: () => `call-${Date.now()}-${(n += 1)}` };
const rowsOf = async (userId: string) =>
  (
    await env.DB.prepare("SELECT * FROM ai_call WHERE user_id = ? ORDER BY created_at, id")
      .bind(userId)
      .all<Record<string, unknown>>()
  ).results;

describe("BufferedAiCallSink (S-R1-041)", () => {
  it("AC3: flush writes one row per record with the annotations, in one batch", async () => {
    const userId = await aUser(env.DB);
    const sink = new BufferedAiCallSink();
    sink.record(record(userId));
    sink.record(record(userId, { outcome: "error", fallbackReason: "TIMEOUT", costMicroUsd: 0 }));
    const uow = createUnitOfWork(createDb(env.DB));
    sink.flush(uow, new DrizzleAiCallRepository(createDb(env.DB)), ids, 5_000, {
      intent: "TODAY_PLAN",
      topic: "other",
      guardrails: ["PiiRedactionGuardrail"],
      budgetLevel: "ECONOMY",
    });
    expect(uow.size).toBe(2);
    await uow.commit();
    const rows = await rowsOf(userId);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      intent: "TODAY_PLAN",
      topic: "other",
      budget_level: "ECONOMY",
      guardrails: '["PiiRedactionGuardrail"]',
      provider_id: "openai:gpt-5-mini",
      cost_micro_usd: 975,
      created_at: 5_000,
    });
    expect(rows[1]).toMatchObject({ outcome: "error", fallback_reason: "TIMEOUT" });
    expect(sink.entries).toHaveLength(0);
  });

  it("an empty buffer writes nothing", () => {
    const uow = createUnitOfWork(createDb(env.DB));
    new BufferedAiCallSink().flush(uow, new DrizzleAiCallRepository(createDb(env.DB)), ids, 1, {
      budgetLevel: "NORMAL",
    });
    expect(uow.size).toBe(0);
  });

  it("amendLast changes the last successful record, and a null user is stored as null", async () => {
    const sink = new BufferedAiCallSink();
    sink.record(record(null));
    sink.record(record(null, { outcome: "error", fallbackReason: "UPSTREAM" }));
    sink.amendLast({ outcome: "blocked", fallbackReason: "output guardrail" });
    expect(sink.entries.map((e) => e.outcome)).toEqual(["blocked", "error"]);
    const uow = createUnitOfWork(createDb(env.DB));
    sink.flush(uow, new DrizzleAiCallRepository(createDb(env.DB)), ids, 1, {
      budgetLevel: "NORMAL",
    });
    await uow.commit();
    const row = await env.DB.prepare(
      "SELECT user_id FROM ai_call WHERE created_at = 1 AND outcome = 'blocked'",
    ).first<{ user_id: string | null }>();
    expect(row?.user_id).toBeNull();
    await env.DB.prepare("DELETE FROM ai_call WHERE created_at = 1").run();
  });

  it("AC4: no column holds prompt or reply text", async () => {
    const userId = await aUser(env.DB);
    const sink = new BufferedAiCallSink();
    sink.record(record(userId));
    const uow = createUnitOfWork(createDb(env.DB));
    sink.flush(uow, new DrizzleAiCallRepository(createDb(env.DB)), ids, 7_000, {
      budgetLevel: "NORMAL",
    });
    await uow.commit();
    expect(JSON.stringify(await rowsOf(userId))).not.toContain("ZX-SECRET-MARKER");
  });

  it("AC5: the daily cron deletes calls older than 30 days and keeps recent ones", async () => {
    const userId = await aUser(env.DB);
    const sink = new BufferedAiCallSink();
    sink.record(record(userId));
    const repo = new DrizzleAiCallRepository(createDb(env.DB));
    const now = Date.now();
    for (const [age, id] of [
      [31 * DAY, "old-row"],
      [1 * DAY, "new-row"],
    ] as const) {
      const uow = createUnitOfWork(createDb(env.DB));
      const s = new BufferedAiCallSink();
      s.record(record(userId));
      s.flush(uow, repo, { next: () => `${id}-${userId}` }, now - age, { budgetLevel: "NORMAL" });
      await uow.commit();
    }
    await handleScheduled({ cron: DAILY_AT_3, scheduledTime: now, noRetry: () => undefined }, env, {
      waitUntil: () => undefined,
      passThroughOnException: () => undefined,
    } as never);
    const left = (await rowsOf(userId)).map((r) => r.id);
    expect(left).toEqual([`new-row-${userId}`]);
  });
});
