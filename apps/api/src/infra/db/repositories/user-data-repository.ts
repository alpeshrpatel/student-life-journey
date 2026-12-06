import { eq, inArray, sql } from "drizzle-orm";
import type {
  UserDataRepository,
  UserDataRows,
} from "../../../modules/identity/user-data-ports.js";
import type { UnitOfWork } from "../../../shared/unit-of-work.js";
import type { Db } from "../client.js";
import {
  aiCall,
  conversation,
  housingOption,
  idempotencyKey,
  message,
  outboxEvent,
  pastPlan,
  plan,
  profile,
  relocationProfile,
  savedPlace,
  task,
  usageCounter,
  user,
} from "../schema/index.js";
import { asDbUnitOfWork } from "../unit-of-work.js";

/** Drops the person's own id from a row; it adds nothing to a file they download. */
function plain<T extends object>(row: T): Record<string, unknown> {
  const { userId: _userId, ...rest } = row as T & { userId?: unknown };
  void _userId;
  return rest;
}

export class DrizzleUserDataRepository implements UserDataRepository {
  constructor(private readonly db: Db) {}

  async readAll(userId: string): Promise<UserDataRows> {
    const { db } = this;
    const [
      profiles,
      relocations,
      plans,
      pastPlans,
      tasks,
      housing,
      places,
      conversations,
      messages,
    ] = await db.batch([
      db.select().from(profile).where(eq(profile.userId, userId)),
      db.select().from(relocationProfile).where(eq(relocationProfile.userId, userId)),
      db.select().from(plan).where(eq(plan.userId, userId)),
      db.select().from(pastPlan).where(eq(pastPlan.userId, userId)),
      db.select().from(task).where(eq(task.userId, userId)),
      db.select().from(housingOption).where(eq(housingOption.userId, userId)),
      db.select().from(savedPlace).where(eq(savedPlace.userId, userId)),
      db.select().from(conversation).where(eq(conversation.userId, userId)),
      db
        .select({
          id: message.id,
          role: message.role,
          content: message.content,
          agent: message.agent,
          intent: message.intent,
          createdAt: message.createdAt,
        })
        .from(message)
        .innerJoin(conversation, eq(conversation.id, message.conversationId))
        .where(eq(conversation.userId, userId)),
    ]);
    return {
      profile: profiles[0] ? plain(profiles[0]) : null,
      relocation: relocations[0] ? plain(relocations[0]) : null,
      plans: plans.map(plain),
      pastPlans: pastPlans.map(plain),
      tasks: tasks.map(plain),
      housingOptions: housing.map(plain),
      savedPlaces: places.map(plain),
      conversation: conversations[0] ? plain(conversations[0]) : null,
      messages: messages.map(plain),
    };
  }

  stageDeleteAll(uow: UnitOfWork, userId: string): void {
    const { db } = this;
    const add = asDbUnitOfWork(uow).add.bind(asDbUnitOfWork(uow));
    // Tables without a foreign key to `user`, then every owned table explicitly (so deletion
    // does not depend on cascades being enforced), then the user row (which cascades the rest).
    add(db.delete(usageCounter).where(eq(usageCounter.subject, userId)));
    add(db.delete(idempotencyKey).where(eq(idempotencyKey.userId, userId)));
    add(db.delete(outboxEvent).where(eq(outboxEvent.userId, userId)));
    add(
      db
        .delete(message)
        .where(
          inArray(
            message.conversationId,
            sql`(select ${conversation.id} from ${conversation} where ${conversation.userId} = ${userId})`,
          ),
        ),
    );
    add(db.delete(conversation).where(eq(conversation.userId, userId)));
    add(db.delete(task).where(eq(task.userId, userId)));
    add(db.delete(plan).where(eq(plan.userId, userId)));
    add(db.delete(pastPlan).where(eq(pastPlan.userId, userId)));
    add(db.delete(housingOption).where(eq(housingOption.userId, userId)));
    add(db.delete(savedPlace).where(eq(savedPlace.userId, userId)));
    add(db.delete(aiCall).where(eq(aiCall.userId, userId)));
    add(db.delete(relocationProfile).where(eq(relocationProfile.userId, userId)));
    add(db.delete(profile).where(eq(profile.userId, userId)));
    add(db.delete(user).where(eq(user.id, userId)));
  }
}
