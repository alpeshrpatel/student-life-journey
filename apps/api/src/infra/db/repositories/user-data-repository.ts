import { eq, inArray, type SQL } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import type { BatchItem } from "drizzle-orm/batch";
import type {
  UserDataRepository,
  UserDataRows,
} from "../../../modules/identity/user-data-ports.js";
import type { UnitOfWork } from "../../../shared/unit-of-work.js";
import type { Db } from "../client.js";
import {
  aiCall,
  conversation,
  feedback,
  housingOption,
  idempotencyKey,
  message,
  notification,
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
      feedbackRows,
      notificationRows,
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
      db.select().from(feedback).where(eq(feedback.userId, userId)),
      db.select().from(notification).where(eq(notification.userId, userId)),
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
      feedback: feedbackRows.map(plain),
      notifications: notificationRows.map(plain),
    };
  }

  stageDeleteAll(uow: UnitOfWork, userId: string): void {
    const add = asDbUnitOfWork(uow);
    for (const statement of ownerDeletes(this.db, (column) => eq(column, userId))) {
      add.add(statement);
    }
  }
}

/**
 * Every statement that removes one or more people and what they own. `owner` says which people:
 * `eq(column, id)` for one, `inArray(column, subquery)` for many. The `user` row goes last, so a
 * subquery that reads `user` or `session` gives the same answer in every statement.
 */
export function ownerDeletes(db: Db, owner: (column: SQLiteColumn) => SQL): BatchItem<"sqlite">[] {
  return [
    // Tables without a foreign key to `user`.
    db.delete(usageCounter).where(owner(usageCounter.subject)),
    db.delete(idempotencyKey).where(owner(idempotencyKey.userId)),
    db.delete(outboxEvent).where(owner(outboxEvent.userId)),
    // Every owned table, explicitly, so deletion does not depend on cascades being enforced.
    db
      .delete(message)
      .where(
        inArray(
          message.conversationId,
          db.select({ id: conversation.id }).from(conversation).where(owner(conversation.userId)),
        ),
      ),
    db.delete(conversation).where(owner(conversation.userId)),
    db.delete(task).where(owner(task.userId)),
    db.delete(plan).where(owner(plan.userId)),
    db.delete(pastPlan).where(owner(pastPlan.userId)),
    db.delete(housingOption).where(owner(housingOption.userId)),
    db.delete(savedPlace).where(owner(savedPlace.userId)),
    db.delete(feedback).where(owner(feedback.userId)),
    db.delete(notification).where(owner(notification.userId)),
    db.delete(aiCall).where(owner(aiCall.userId)),
    db.delete(relocationProfile).where(owner(relocationProfile.userId)),
    db.delete(profile).where(owner(profile.userId)),
    // Sessions, accounts and anything else with a cascade go with the user.
    db.delete(user).where(owner(user.id)),
  ];
}
