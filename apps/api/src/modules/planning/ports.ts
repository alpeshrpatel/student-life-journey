import type { NewTask, Task, TaskStatus } from "@slj/domain";
import type { UnitOfWork } from "../../shared/unit-of-work.js";

export type TaskPatch = Partial<
  Pick<
    Task,
    | "title"
    | "reason"
    | "priority"
    | "phase"
    | "dayIndex"
    | "category"
    | "estimateMinutes"
    | "dueDate"
    | "sortOrder"
  >
>;

export interface TaskRepository {
  /** Ordered by sortOrder, then createdAt. */
  listByUser(userId: string, filter?: { status?: TaskStatus }): Promise<Task[]>;
  findById(userId: string, taskId: string): Promise<Task | null>;
  /** Chunked: at most 100 bound parameters per statement (5 rows of 17 columns). */
  insertMany(uow: UnitOfWork, tasks: NewTask[]): void;
  update(uow: UnitOfWork, userId: string, taskId: string, patch: TaskPatch, now: number): void;
  /** completedAt = now when DONE, null otherwise. */
  setStatus(uow: UnitOfWork, userId: string, taskId: string, status: TaskStatus, now: number): void;
  dismissMany(uow: UnitOfWork, userId: string, taskIds: string[], now: number): void;
  /** Only deletes rows WHERE source = 'USER'. */
  deleteUserTask(uow: UnitOfWork, userId: string, taskId: string): void;
}

export type PlanTrigger =
  | "onboarding"
  | "manual"
  | "arrival_date_changed"
  | "housing_status_changed"
  | "profile_changed"
  | "enhancement";

export interface PlanRecord {
  id: string;
  userId: string;
  version: number;
  summary: string;
  generatedBy: string;
  trigger: PlanTrigger;
  contextHash: string;
  /** Epoch milliseconds. */
  createdAt: number;
}

export interface PlanRepository {
  latest(userId: string): Promise<PlanRecord | null>;
  insert(uow: UnitOfWork, plan: PlanRecord): void;
  /** Deletes versions <= (max − keep). */
  pruneOld(uow: UnitOfWork, userId: string, keep: number): void;
  /** Stores a read-only copy of a plan and keeps only the newest `keep` copies. */
  archive(uow: UnitOfWork, record: PastPlanRecord, keep: number): void;
  /** Newest first. */
  listPast(userId: string): Promise<PastPlanRecord[]>;
}

export interface PastPlanTask {
  title: string;
  phase: string;
  status: "OPEN" | "DONE";
  dueDate: string | null;
}

export interface PastPlanRecord {
  id: string;
  userId: string;
  destination: string;
  arrivalDate: string;
  summary: string;
  tasks: PastPlanTask[];
  /** Epoch milliseconds. */
  archivedAt: number;
}
