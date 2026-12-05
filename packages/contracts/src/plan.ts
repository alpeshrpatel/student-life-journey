import { JourneyPhaseSchema } from "@slj/domain";
import { z } from "zod";
import { IsoInstantSchema } from "./common.js";
import { TaskSchema } from "./tasks.js";

export const PlanResponseSchema = z.object({
  version: z.number().int(),
  summary: z.string(),
  /** true when generatedBy starts with "ai:". */
  enhanced: z.boolean(),
  generatedAt: IsoInstantSchema,
  lateArrival: z.boolean(),
  journeyPhase: JourneyPhaseSchema,
  currentDayIndex: z.number().int().min(1).max(7).nullable(),
  /** Every status except DISMISSED, ordered by sortOrder. */
  tasks: z.array(TaskSchema),
});
export type PlanResponse = z.infer<typeof PlanResponseSchema>;

export const PastPlanSchema = z.object({
  id: z.string(),
  destination: z.string(),
  arrivalDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  summary: z.string(),
  archivedAt: IsoInstantSchema,
  tasks: z.array(
    z.object({
      title: z.string(),
      phase: z.string(),
      status: z.enum(["OPEN", "DONE"]),
      dueDate: z.string().nullable(),
    }),
  ),
});
export const PastPlansResponseSchema = z.object({ plans: z.array(PastPlanSchema).max(5) });
export type PastPlansResponse = z.infer<typeof PastPlansResponseSchema>;
