import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { countingD1 } from "../src/infra/db/counting-d1.js";
import { createDb } from "../src/infra/db/client.js";
import { DrizzleConversationRepository } from "../src/infra/db/repositories/conversation-repository.js";
import { createUnitOfWork } from "../src/infra/db/unit-of-work.js";
import type { StoredMessage } from "../src/modules/concierge/ports.js";
import { aUser } from "./helpers/db.js";

const repo = (d1: D1Database = env.DB) => new DrizzleConversationRepository(createDb(d1));
let n = 0;
const msg = (role: "USER" | "ASSISTANT", content: string, at: number): StoredMessage => ({
  id: `m-${Date.now()}-${(n += 1)}`,
  role,
  content,
  agent: role === "ASSISTANT" ? "planning" : null,
  intent: role === "ASSISTANT" ? "TODAY_PLAN" : null,
  createdAt: at,
});

async function turn(
  userId: string,
  conversationId: string | null,
  i: number,
  extra: Partial<Parameters<DrizzleConversationRepository["stageTurn"]>[1]> = {},
  d1: D1Database = env.DB,
): Promise<string> {
  const newConversationId = `c-${userId}`;
  const uow = createUnitOfWork(createDb(d1));
  repo(d1).stageTurn(uow, {
    userId,
    conversationId,
    newConversationId,
    user: msg("USER", `q${i}`, 1_000 + i * 10),
    assistant: msg("ASSISTANT", `a${i}`, 1_000 + i * 10),
    now: 1_000 + i * 10,
    ...extra,
  });
  await uow.commit();
  return conversationId ?? newConversationId;
}

describe("DrizzleConversationRepository (S-R1-057)", () => {
  it("AC1: the first turn creates the conversation and both messages in one database call", async () => {
    const userId = await aUser(env.DB);
    const counting = countingD1(env.DB);
    await turn(userId, null, 0, {}, counting.d1);
    expect(counting.calls()).toBe(1);
    const state = await repo().load(userId);
    expect(state).toMatchObject({
      id: `c-${userId}`,
      summary: null,
      summarizedTurns: 0,
      totalMessages: 2,
    });
    expect(state.recent.map((m) => [m.role, m.content])).toEqual([
      ["USER", "q0"],
      ["ASSISTANT", "a0"],
    ]);
    expect(state.recent[1]).toMatchObject({ agent: "planning", intent: "TODAY_PLAN" });
  });

  it("a user with no conversation gets the empty state", async () => {
    const userId = await aUser(env.DB);
    expect(await repo().load(userId)).toEqual({
      id: null,
      summary: null,
      summarizedTurns: 0,
      totalMessages: 0,
      recent: [],
    });
  });

  it("AC2: with 30 messages, load returns the last 12 in order and the total, in one database call", async () => {
    const userId = await aUser(env.DB);
    let id: string | null = null;
    for (let i = 0; i < 15; i++) id = await turn(userId, id, i);
    const counting = countingD1(env.DB);
    const state = await repo(counting.d1).load(userId);
    expect(counting.calls()).toBe(1);
    expect(state.totalMessages).toBe(30);
    expect(state.recent).toHaveLength(12);
    expect(state.recent.map((m) => m.content)).toEqual(
      Array.from({ length: 6 }, (_, k) => [`q${9 + k}`, `a${9 + k}`]).flat(),
    );
  });

  it("a later turn can update the summary", async () => {
    const userId = await aUser(env.DB);
    const id = await turn(userId, null, 0);
    await turn(userId, id, 1, { summary: { text: "Asked about SIMs.", summarizedTurns: 1 } });
    expect(await repo().load(userId)).toMatchObject({
      summary: "Asked about SIMs.",
      summarizedTurns: 1,
      totalMessages: 4,
    });
  });

  it("history returns newest last and never more than 50", async () => {
    const userId = await aUser(env.DB);
    let id: string | null = null;
    for (let i = 0; i < 30; i++) id = await turn(userId, id, i);
    const h = await repo().history(userId, 500);
    expect(h).toHaveLength(50);
    expect(h.at(-1)?.content).toBe("a29");
    expect((await repo().history(userId, 3)).map((m) => m.content)).toEqual(["a28", "q29", "a29"]);
    expect(await repo().history(userId, 0)).toEqual([]);
  });

  it("AC4: user B never sees user A's messages", async () => {
    const a = await aUser(env.DB);
    const b = await aUser(env.DB);
    await turn(a, null, 0);
    expect((await repo().load(b)).recent).toEqual([]);
    expect(await repo().history(b, 50)).toEqual([]);
    expect((await repo().load(a)).totalMessages).toBe(2);
  });

  it("AC5: clear removes the conversation and all its messages", async () => {
    const userId = await aUser(env.DB);
    const id = await turn(userId, null, 0);
    await turn(userId, id, 1);
    await repo().clear(userId);
    expect((await repo().load(userId)).id).toBeNull();
    const left = await env.DB.prepare("SELECT COUNT(*) AS n FROM message WHERE conversation_id = ?")
      .bind(`c-${userId}`)
      .first<{ n: number }>();
    expect(left?.n).toBe(0);
  });

  it("content longer than 2,000 characters is cut", async () => {
    const userId = await aUser(env.DB);
    await turn(userId, null, 0, { user: msg("USER", "x".repeat(2500), 1_000) });
    expect((await repo().load(userId)).recent[0]?.content).toHaveLength(2000);
  });

  it("a second creator for the same user fails the batch and writes nothing", async () => {
    const userId = await aUser(env.DB);
    await turn(userId, null, 0);
    await expect(turn(userId, null, 1, { newConversationId: "c-other" })).rejects.toThrow();
    expect((await repo().load(userId)).totalMessages).toBe(2);
  });

  it("deleting the user removes the conversation", async () => {
    const userId = await aUser(env.DB);
    await turn(userId, null, 0);
    await env.DB.prepare("DELETE FROM user WHERE id = ?").bind(userId).run();
    const left = await env.DB.prepare("SELECT COUNT(*) AS n FROM conversation WHERE user_id = ?")
      .bind(userId)
      .first<{ n: number }>();
    expect(left?.n).toBe(0);
  });
});
