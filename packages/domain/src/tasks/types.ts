import { z } from "zod";

export const PrioritySchema = z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]);
export type Priority = z.infer<typeof PrioritySchema>;

export const TaskCategorySchema = z.enum([
  "TRAVEL",
  "HOUSING",
  "CONNECTIVITY",
  "FOOD",
  "TRANSPORT",
  "MONEY",
  "SAFETY",
  "HEALTH",
  "DAILY_LIVING",
]);
export type TaskCategory = z.infer<typeof TaskCategorySchema>;

export const PlanPhaseSchema = z.enum([
  "BEFORE_ARRIVAL",
  "FIRST_24_HOURS",
  "FIRST_7_DAYS",
  "ONGOING",
]);
export type PlanPhase = z.infer<typeof PlanPhaseSchema>;

export const TaskStatusSchema = z.enum(["OPEN", "DONE", "DISMISSED"]);
export type TaskStatus = z.infer<typeof TaskStatusSchema>;

export const TaskSourceSchema = z.enum(["BASELINE", "AI", "USER"]);
export type TaskSource = z.infer<typeof TaskSourceSchema>;

export interface Task {
  id: string;
  userId: string;
  title: string;
  reason: string | null;
  priority: Priority;
  phase: PlanPhase;
  /** 1–7 only when phase is FIRST_7_DAYS. */
  dayIndex: number | null;
  category: TaskCategory;
  status: TaskStatus;
  source: TaskSource;
  /** Set for BASELINE and AI tasks, null for USER tasks. */
  templateKey: string | null;
  estimateMinutes: number | null;
  /** YYYY-MM-DD */
  dueDate: string | null;
  sortOrder: number;
  completedAt: number | null;
  createdAt: number;
  updatedAt: number;
}

export type NewTask = Omit<Task, "completedAt">;

export interface PlanTaskDraft {
  templateKey: string;
  title: string;
  reason: string;
  priority: Priority;
  phase: PlanPhase;
  dayIndex: number | null;
  category: TaskCategory;
  estimateMinutes: number | null;
  dueDate: string | null;
  sortOrder: number;
}

export interface PlanDraft {
  summary: string;
  tasks: PlanTaskDraft[];
}

export interface TaskSummary {
  id: string;
  title: string;
  reason: string | null;
  priority: Priority;
  phase: PlanPhase;
  category: TaskCategory;
  dueDate: string | null;
  score?: number;
}

/** FIRST_7_DAYS needs a day 1–7; every other phase needs null. */
export function isValidDayIndex(phase: PlanPhase, dayIndex: number | null): boolean {
  if (phase === "FIRST_7_DAYS") {
    return dayIndex !== null && Number.isInteger(dayIndex) && dayIndex >= 1 && dayIndex <= 7;
  }
  return dayIndex === null;
}

export const PRIORITY_ORDER: Record<Priority, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};
