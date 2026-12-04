import { HousingInputsSchema, RiskKeySchema } from "@slj/domain";
import { z } from "zod";
import { IsoInstantSchema } from "./common.js";
import { HousingEvaluationSchema } from "./housing.js";

export const HousingOptionSchema = z.object({
  id: z.string(),
  label: z.string(),
  inputs: HousingInputsSchema,
  riskKeys: z.array(RiskKeySchema),
  inputSource: z.enum(["MANUAL", "PASTE"]),
  /** Computed on read against the budgets as they are now. */
  evaluation: HousingEvaluationSchema,
  createdAt: IsoInstantSchema,
  updatedAt: IsoInstantSchema,
});
export type HousingOptionDto = z.infer<typeof HousingOptionSchema>;

export const HousingOptionListResponseSchema = z.object({
  options: z.array(HousingOptionSchema),
  housingBudgetMinor: z.number().int().nullable(),
});
export type HousingOptionListResponse = z.infer<typeof HousingOptionListResponseSchema>;

export const SaveHousingOptionRequestSchema = z.object({
  label: z.string().trim().min(1).max(80),
  inputs: HousingInputsSchema,
  riskKeys: z.array(RiskKeySchema).max(5).default([]),
  inputSource: z.enum(["MANUAL", "PASTE"]).default("MANUAL"),
});
export type SaveHousingOptionRequest = z.infer<typeof SaveHousingOptionRequestSchema>;
export type SaveHousingOptionRequestInput = z.input<typeof SaveHousingOptionRequestSchema>;

export const UpdateHousingOptionRequestSchema = z
  .object({
    label: z.string().trim().min(1).max(80),
    inputs: HousingInputsSchema,
    riskKeys: z.array(RiskKeySchema).max(5),
    inputSource: z.enum(["MANUAL", "PASTE"]),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to change" });
export type UpdateHousingOptionRequest = z.infer<typeof UpdateHousingOptionRequestSchema>;
