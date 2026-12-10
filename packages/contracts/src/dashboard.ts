import {
  HousingStatusSchema,
  JourneyPhaseSchema,
  IsoDateSchema,
  LifecycleStageSchema,
  PrioritySchema,
  TaskCategorySchema,
} from "@slj/domain";
import { z } from "zod";

export const DashboardPrioritySchema = z.object({
  id: z.string().nullable(), // null in R0 (not a stored task yet)
  key: z.string(),
  title: z.string(),
  reason: z.string(),
  priority: PrioritySchema,
  category: TaskCategorySchema,
  estimateMinutes: z.number().int().nullable(),
});
export type DashboardPriority = z.infer<typeof DashboardPrioritySchema>;

/** How much of the plan is done, overall and per part of life. A planning aid, not a grade. */
export const ReadinessSchema = z.object({
  score: z.number().int().min(0).max(100),
  stage: LifecycleStageSchema,
  categories: z.array(
    z.object({
      category: TaskCategorySchema,
      percent: z.number().int().min(0).max(100).nullable(),
      done: z.number().int(),
      total: z.number().int(),
    }),
  ),
});
export type DashboardReadiness = z.infer<typeof ReadinessSchema>;

export const DashboardResponseSchema = z.object({
  greetingName: z.string().nullable(),
  origin: z.string(),
  destination: z.string(),
  arrivalDate: IsoDateSchema,
  arrivalTime: z.string().nullable(),
  daysUntilArrival: z.number().int(),
  housingStatus: HousingStatusSchema,
  housingBudgetMinor: z.number().int().nullable(),
  currency: z.string().length(3),
  topPriorities: z.array(DashboardPrioritySchema).max(4),
  // R1 additions (S-R1-020)
  journeyPhase: JourneyPhaseSchema,
  lateArrival: z.boolean(),
  openTaskCount: z.number().int(),
  doneTaskCount: z.number().int(),
  nextAction: z
    .object({
      taskId: z.string(),
      title: z.string(),
      reason: z.string().nullable(),
      screen: z.enum(["housing", "places", "tasks", "visa", "documents"]),
    })
    .nullable(),
  /** True when this request rebuilt a plan made from older templates; the app reloads its lists. */
  planRefreshed: z.boolean().optional(),
  /** null when the readiness flag is off or the person has no tasks */
  readiness: ReadinessSchema.nullable(),
});
export type DashboardResponse = z.infer<typeof DashboardResponseSchema>;
