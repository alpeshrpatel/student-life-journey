import {
  IsoDateSchema,
  PlanPhaseSchema,
  PrioritySchema,
  TaskCategorySchema,
  TaskSourceSchema,
  TaskStatusSchema,
} from "@slj/domain";
import { z } from "zod";
import { IsoInstantSchema } from "./common.js";

export const TaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  reason: z.string().nullable(),
  priority: PrioritySchema,
  phase: PlanPhaseSchema,
  dayIndex: z.number().int().min(1).max(7).nullable(),
  category: TaskCategorySchema,
  status: TaskStatusSchema,
  source: TaskSourceSchema,
  /** Which plan step made it ("docs.passport"); null for the mover's own tasks. Dec 2026. */
  templateKey: z.string().nullable().default(null),
  estimateMinutes: z.number().int().nullable(),
  dueDate: IsoDateSchema.nullable(),
  sortOrder: z.number().int(),
  completedAt: IsoInstantSchema.nullable(),
});
export type TaskDto = z.infer<typeof TaskSchema>;

export const TaskListResponseSchema = z.object({ tasks: z.array(TaskSchema) });
export type TaskListResponse = z.infer<typeof TaskListResponseSchema>;

export const TaskListQuerySchema = z.object({ status: TaskStatusSchema.optional() });
export type TaskListQuery = z.infer<typeof TaskListQuerySchema>;

export const CreateTaskRequestSchema = z.object({
  title: z.string().trim().min(3).max(80),
  priority: PrioritySchema.default("MEDIUM"),
  category: TaskCategorySchema.default("DAILY_LIVING"),
  dueDate: IsoDateSchema.nullable().default(null),
});
export type CreateTaskRequest = z.infer<typeof CreateTaskRequestSchema>;
export type CreateTaskRequestInput = z.input<typeof CreateTaskRequestSchema>;

export const UpdateTaskRequestSchema = z
  .object({
    status: TaskStatusSchema.optional(),
    title: z.string().trim().min(3).max(80).optional(),
  })
  .refine((v) => v.status !== undefined || v.title !== undefined, { message: "Nothing to change" });
export type UpdateTaskRequest = z.infer<typeof UpdateTaskRequestSchema>;
