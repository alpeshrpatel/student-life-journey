import { z } from "zod";

/** No verdict and no numeric field: the verdict and every number come from code. */
export const HousingExplanationSchema = z.object({
  explanation: z.string().min(1).max(600),
  tips: z.array(z.string().min(1).max(160)).max(4),
});
export type HousingExplanation = z.infer<typeof HousingExplanationSchema>;
