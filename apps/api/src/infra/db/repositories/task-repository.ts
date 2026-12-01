import type { NewTask, Task, TaskStatus } from "@slj/domain";
import { and, asc, eq, inArray } from "drizzle-orm";
import type { TaskPatch, TaskRepository } from "../../../modules/planning/ports.js";
import type { Db } from "../client.js";
import { task } from "../schema/index.js";
import { asDbUnitOfWork, type UnitOfWork } from "../unit-of-work.js";

type Row = typeof task.$inferSelect;

/** D1 allows 100 bound parameters per statement; a task row binds 17. */
export const TASK_INSERT_CHUNK = 5;

export function toTask(row: Row): Task {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    reason: row.reason,
    priority: row.priority,
    phase: row.phase,
    dayIndex: row.dayIndex,
    category: row.category,
    status: row.status,
    source: row.source,
    templateKey: row.templateKey,
    estimateMinutes: row.estimateMinutes,
    dueDate: row.dueDate,
    sortOrder: row.sortOrder,
    completedAt: row.completedAt?.getTime() ?? null,
    createdAt: row.createdAt.getTime(),
    updatedAt: row.updatedAt.getTime(),
  };
}

function toRow(t: NewTask): typeof task.$inferInsert {
  return {
    ...t,
    completedAt: t.status === "DONE" ? new Date(t.updatedAt) : null,
    createdAt: new Date(t.createdAt),
    updatedAt: new Date(t.updatedAt),
  };
}

export class DrizzleTaskRepository implements TaskRepository {
  constructor(private readonly db: Db) {}

  async listByUser(userId: string, filter: { status?: TaskStatus } = {}): Promise<Task[]> {
    const where =
      filter.status === undefined
        ? eq(task.userId, userId)
        : and(eq(task.userId, userId), eq(task.status, filter.status));
    const rows = await this.db
      .select()
      .from(task)
      .where(where)
      .orderBy(asc(task.sortOrder), asc(task.createdAt));
    return rows.map(toTask);
  }

  async findById(userId: string, taskId: string): Promise<Task | null> {
    const rows = await this.db
      .select()
      .from(task)
      .where(and(eq(task.userId, userId), eq(task.id, taskId)))
      .limit(1);
    const row = rows[0];
    return row === undefined ? null : toTask(row);
  }

  insertMany(uow: UnitOfWork, tasks: NewTask[]): void {
    for (let i = 0; i < tasks.length; i += TASK_INSERT_CHUNK) {
      const chunk = tasks.slice(i, i + TASK_INSERT_CHUNK).map(toRow);
      asDbUnitOfWork(uow).add(this.db.insert(task).values(chunk));
    }
  }

  update(uow: UnitOfWork, userId: string, taskId: string, patch: TaskPatch, now: number): void {
    asDbUnitOfWork(uow).add(
      this.db
        .update(task)
        .set({ ...patch, updatedAt: new Date(now) })
        .where(and(eq(task.userId, userId), eq(task.id, taskId))),
    );
  }

  setStatus(
    uow: UnitOfWork,
    userId: string,
    taskId: string,
    status: TaskStatus,
    now: number,
  ): void {
    asDbUnitOfWork(uow).add(
      this.db
        .update(task)
        .set({
          status,
          completedAt: status === "DONE" ? new Date(now) : null,
          updatedAt: new Date(now),
        })
        .where(and(eq(task.userId, userId), eq(task.id, taskId))),
    );
  }

  dismissMany(uow: UnitOfWork, userId: string, taskIds: string[], now: number): void {
    // Two params are taken by user_id and the timestamps; stay well under 100.
    for (let i = 0; i < taskIds.length; i += 90) {
      asDbUnitOfWork(uow).add(
        this.db
          .update(task)
          .set({ status: "DISMISSED", completedAt: null, updatedAt: new Date(now) })
          .where(and(eq(task.userId, userId), inArray(task.id, taskIds.slice(i, i + 90)))),
      );
    }
  }

  deleteUserTask(uow: UnitOfWork, userId: string, taskId: string): void {
    asDbUnitOfWork(uow).add(
      this.db
        .delete(task)
        .where(and(eq(task.userId, userId), eq(task.id, taskId), eq(task.source, "USER"))),
    );
  }
}
