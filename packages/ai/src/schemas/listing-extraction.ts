import { HousingFieldSchema, RiskKeySchema } from "@slj/domain";
import { z } from "zod";

export const ListingExtractionSchema = z.object({
  label: z.string().max(80).optional(),
  fields: z
    .array(
      z.object({
        field: HousingFieldSchema,
        /** Major units as written in the listing. */
        amount: z.number().nonnegative(),
        evidence: z.string().min(1).max(200),
      }),
    )
    .max(12),
  riskSignals: z
    .array(z.object({ key: RiskKeySchema, evidence: z.string().min(1).max(200) }))
    .max(5),
});
export type ListingExtraction = z.infer<typeof ListingExtractionSchema>;
