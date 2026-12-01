import {
  type Clock,
  currentDayIndex,
  daysUntilArrival,
  type IdGenerator,
  journeyPhaseFor,
  type NewTask,
  type PlanPhase,
  type Priority,
  type Task,
  type TaskCategory,
  type TaskStatus,
} from "@slj/domain";
import {
  ConflictError,
  NotFoundError,
  OnboardingRequiredError,
  ValidationError,
} from "../../shared/errors.js";
import { changesOf, type UnitOfWork } from "../../shared/unit-of-work.js";
import type { EventBus } from "../events/event-bus.js";
import type { RelocationRepository } from "../relocation/ports.js";
import type { TaskRepository } from "./ports.js";

export interface CreateTaskInput {
  title: string;
  priority: Priority;
  category: TaskCategory;
  dueDate: string | null;
}

export interface UpdateTaskInput {
  status?: TaskStatus | undefined;
  title?: string | undefined;
}

/** User tasks sort after every generated task, in creation order. */
const USER_SORT_BASE = 1_000_000;
const SORT_EPOCH = Date.UTC(2026, 0, 1);

export interface TaskServiceDeps {
  tasks: TaskRepository;
  relocation: RelocationRepository;
  events: EventBus;
  uow: () => UnitOfWork;
  clock: Clock;
  ids: IdGenerator;
}

/** The four task routes (03 §7). Ownership is in every WHERE; at most one read and one commit. */
export class TaskService {
  constructor(private readonly deps: TaskServiceDeps) {}

  list(userId: string, status?: TaskStatus): Promise<Task[]> {
    return this.deps.tasks.listByUser(userId, status === undefined ? {} : { status });
  }

  async create(userId: string, input: CreateTaskInput): Promise<Task> {
    const { relocation, tasks, clock, ids } = this.deps;
    const profile = await relocation.findByUser(userId);
    if (profile === null) throw new OnboardingRequiredError();
    const now = clock.now();
    const days = daysUntilArrival(profile.arrivalDate, now, profile.destinationTz);
    let phase: PlanPhase = journeyPhaseFor(days).focusPlanPhase;
    let dayIndex: number | null = null;
    if (phase === "FIRST_7_DAYS") {
      dayIndex = currentDayIndex(days);
      if (dayIndex === null) phase = "ONGOING";
    }
    const task: NewTask = {
      id: ids.next(),
      userId,
      title: input.title,
      reason: null,
      priority: input.priority,
      phase,
      dayIndex,
      category: input.category,
      status: "OPEN",
      source: "USER",
      templateKey: null,
      estimateMinutes: null,
      dueDate: input.dueDate,
      sortOrder: USER_SORT_BASE + Math.floor((now - SORT_EPOCH) / 1000),
      createdAt: now,
      updatedAt: now,
    };
    const uow = this.deps.uow();
    tasks.insertMany(uow, [task]);
    await uow.commit();
    return { ...task, completedAt: null };
  }

  async update(userId: string, taskId: string, input: UpdateTaskInput): Promise<Task> {
    const { tasks, events, clock } = this.deps;
    const current = await tasks.findById(userId, taskId);
    if (current === null) throw new NotFoundError("Task");
    if (input.title !== undefined && current.source !== "USER") {
      throw new ValidationError("Only your own tasks can be renamed");
    }
    const now = clock.now();
    const statusChanges = input.status !== undefined && input.status !== current.status;
    const titleChanges = input.title !== undefined && input.title !== current.title;
    if (!statusChanges && !titleChanges) return current;

    const uow = this.deps.uow();
    let next: Task = { ...current, updatedAt: now };
    if (titleChanges && input.title !== undefined) {
      tasks.update(uow, userId, taskId, { title: input.title }, now);
      next = { ...next, title: input.title };
    }
    if (statusChanges && input.status !== undefined) {
      tasks.setStatus(uow, userId, taskId, input.status, now);
      events.publish(uow, { type: "TaskStatusChanged", userId, taskId, status: input.status });
      next = { ...next, status: input.status, completedAt: input.status === "DONE" ? now : null };
    }
    const results = await uow.commit();
    if (changesOf(results, 0) === 0) throw new NotFoundError("Task");
    return next;
  }

  async remove(userId: string, taskId: string): Promise<void> {
    const { tasks } = this.deps;
    const current = await tasks.findById(userId, taskId);
    if (current === null) throw new NotFoundError("Task");
    if (current.source !== "USER") throw new ConflictError("Dismiss this task instead");
    const uow = this.deps.uow();
    tasks.deleteUserTask(uow, userId, taskId);
    if (changesOf(await uow.commit(), 0) === 0) throw new NotFoundError("Task");
  }
}
