import { desc, eq, sql } from "drizzle-orm";
import {
  MAX_MESSAGE_CHARS,
  type ConversationRepository,
  type ConversationState,
  type StoredMessage,
} from "../../../modules/concierge/ports.js";
import type { UnitOfWork } from "../../../shared/unit-of-work.js";
import type { Db } from "../client.js";
import { conversation, message } from "../schema/index.js";
import { asDbUnitOfWork } from "../unit-of-work.js";

const RECENT = 12;
const MAX_HISTORY = 50;

type MessageRow = typeof message.$inferSelect;
const toStored = (r: MessageRow): StoredMessage => ({
  id: r.id,
  role: r.role,
  content: r.content,
  agent: r.agent,
  intent: r.intent,
  createdAt: r.createdAt.getTime(),
});

export class DrizzleConversationRepository implements ConversationRepository {
  constructor(private readonly db: Db) {}

  private lastMessages(userId: string, limit: number) {
    return this.db
      .select({ m: message })
      .from(message)
      .innerJoin(conversation, eq(conversation.id, message.conversationId))
      .where(eq(conversation.userId, userId))
      .orderBy(desc(message.createdAt), desc(sql`${message}.rowid`))
      .limit(limit);
  }

  async load(userId: string): Promise<ConversationState> {
    const [conv, count, recent] = await this.db.batch([
      this.db.select().from(conversation).where(eq(conversation.userId, userId)),
      this.db
        .select({ n: sql<number>`count(*)` })
        .from(message)
        .innerJoin(conversation, eq(conversation.id, message.conversationId))
        .where(eq(conversation.userId, userId)),
      this.lastMessages(userId, RECENT),
    ]);
    const row = conv[0];
    if (row === undefined) {
      return { id: null, summary: null, summarizedTurns: 0, totalMessages: 0, recent: [] };
    }
    return {
      id: row.id,
      summary: row.summary,
      summarizedTurns: row.summarizedTurns,
      totalMessages: count[0]?.n ?? 0,
      recent: recent.map((r) => toStored(r.m)).reverse(),
    };
  }

  stageTurn(uow: UnitOfWork, args: Parameters<ConversationRepository["stageTurn"]>[1]): void {
    const dbUow = asDbUnitOfWork(uow);
    const at = new Date(args.now);
    const id = args.conversationId ?? args.newConversationId;
    if (args.conversationId === null) {
      // The unique index on user_id makes a racing second creator fail the whole batch.
      dbUow.add(
        this.db.insert(conversation).values({
          id,
          userId: args.userId,
          summary: args.summary?.text ?? null,
          summarizedTurns: args.summary?.summarizedTurns ?? 0,
          createdAt: at,
          updatedAt: at,
        }),
      );
    }
    const assistantAt = Math.max(args.assistant.createdAt, args.user.createdAt + 1);
    for (const [m, createdAt] of [
      [args.user, args.user.createdAt],
      [args.assistant, assistantAt],
    ] as const) {
      dbUow.add(
        this.db.insert(message).values({
          id: m.id,
          conversationId: id,
          role: m.role,
          content: m.content.slice(0, MAX_MESSAGE_CHARS),
          agent: m.agent,
          intent: m.intent,
          createdAt: new Date(createdAt),
        }),
      );
    }
    if (args.conversationId !== null) {
      dbUow.add(
        this.db
          .update(conversation)
          .set({
            updatedAt: at,
            ...(args.summary === undefined
              ? {}
              : { summary: args.summary.text, summarizedTurns: args.summary.summarizedTurns }),
          })
          .where(eq(conversation.id, id)),
      );
    }
  }

  async history(userId: string, limit: number): Promise<StoredMessage[]> {
    const n = Math.max(0, Math.min(Math.trunc(limit), MAX_HISTORY));
    if (n === 0) return [];
    const rows = await this.lastMessages(userId, n);
    return rows.map((r) => toStored(r.m)).reverse();
  }

  async clear(userId: string): Promise<void> {
    await this.db.delete(conversation).where(eq(conversation.userId, userId));
  }
}
