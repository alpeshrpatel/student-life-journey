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
