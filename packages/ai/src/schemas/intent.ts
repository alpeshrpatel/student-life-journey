import { z } from "zod";

export const IntentSchema = z.enum([
  "TODAY_PLAN",
  "TOP_TASKS",
  "AFFORDABILITY",
  "PLACES",
  "SHOPPING_LIST",
  "TRANSPORTATION",
  "FLIGHT_PREP",
  "GENERAL",
  "OUT_OF_SCOPE",
  "EMERGENCY",
]);
export const IntentClassificationSchema = z.object({
  intent: IntentSchema,
  confidence: z.number().min(0).max(1),
});
export type Intent = z.infer<typeof IntentSchema>;
export type IntentClassification = z.infer<typeof IntentClassificationSchema>;
