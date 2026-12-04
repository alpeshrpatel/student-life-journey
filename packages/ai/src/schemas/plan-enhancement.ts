import { PlanPhaseSchema, PrioritySchema, TaskCategorySchema } from "@slj/domain";
import { z } from "zod";

export const PlanEnhancementSchema = z.object({
  summary: z.string().min(1).max(600),
  reasons: z
    .array(z.object({ templateKey: z.string().min(1), reason: z.string().min(1).max(240) }))
    .max(60),
  extraTasks: z
    .array(
      z.object({
        title: z.string().min(3).max(80),
        reason: z.string().min(1).max(240),
        priority: PrioritySchema,
        phase: PlanPhaseSchema,
        category: TaskCategorySchema,
        estimateMinutes: z.number().int().min(5).max(240).optional(),
      }),
    )
    .max(5),
});
export type PlanEnhancement = z.infer<typeof PlanEnhancementSchema>;
