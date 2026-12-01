import {
  CostFlagSchema,
  HousingFieldSchema,
  HousingInputsSchema,
  RiskKeySchema,
  VerdictSchema,
} from "@slj/domain";
import { z } from "zod";

const CostBreakdownSchema = z.object({
  totalMinor: z.number().int(),
  lines: z.array(z.object({ field: HousingFieldSchema, amountMinor: z.number().int() })),
});

/** Code-computed result for one place (S-R1-024 contract). */
export const HousingEvaluationSchema = z.object({
  currency: z.string().length(3),
  monthly: CostBreakdownSchema,
  moveIn: CostBreakdownSchema,
  verdict: VerdictSchema,
  budgetUsedPct: z.number().int().nullable(),
  overByMinor: z.number().int().nullable(),
  flags: z.array(CostFlagSchema),
  riskKeys: z.array(RiskKeySchema),
  riskWarning: z.string().nullable(),
  rough: z.boolean(),
});
export type HousingEvaluation = z.infer<typeof HousingEvaluationSchema>;

export const EvaluateHousingRequestSchema = z.object({
  inputs: HousingInputsSchema,
  riskKeys: z.array(RiskKeySchema).max(5).default([]),
});
export type EvaluateHousingRequest = z.infer<typeof EvaluateHousingRequestSchema>;
/** What a client sends: `riskKeys` may be left out. */
export type EvaluateHousingRequestInput = z.input<typeof EvaluateHousingRequestSchema>;

export const HousingExplanationSchema = z.object({
  text: z.string(),
  tips: z.array(z.string()).max(4),
  source: z.enum(["template", "ai"]),
});
export type HousingExplanation = z.infer<typeof HousingExplanationSchema>;

export const EvaluateHousingResponseSchema = z.object({
  evaluation: HousingEvaluationSchema,
  /** null until S-R1-060. */
  explanation: HousingExplanationSchema.nullable(),
});
export type EvaluateHousingResponse = z.infer<typeof EvaluateHousingResponseSchema>;
