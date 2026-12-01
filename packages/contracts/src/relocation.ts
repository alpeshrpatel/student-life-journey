import {
  HousingStatusSchema,
  IsoDateSchema,
  TimeOfDaySchema,
  TransportPrefSchema,
} from "@slj/domain";
import { z } from "zod";
import { IsoInstantSchema } from "./common.js";

const MoneyMinor = z.number().int().positive().max(100_000_000);

export const OnboardingRequestSchema = z
  .object({
    origin: z.string().trim().min(2).max(120),
    destination: z.string().trim().min(2).max(120),
    arrivalDate: IsoDateSchema,
    arrivalTime: TimeOfDaySchema.nullable().default(null),
    monthlyBudgetMinor: MoneyMinor.nullable(),
    housingStatus: HousingStatusSchema,
    housingBudgetMinor: MoneyMinor.nullable(),
    transportPrefs: z.array(TransportPrefSchema).max(5).default(["PUBLIC_TRANSIT"]),
  })
  .refine((v) => v.housingStatus !== "SEARCHING" || v.housingBudgetMinor !== null, {
    path: ["housingBudgetMinor"],
    message: "Required while searching",
  });
export type OnboardingRequest = z.infer<typeof OnboardingRequestSchema>;
/** What a client sends: fields with defaults may be left out. */
export type OnboardingRequestInput = z.input<typeof OnboardingRequestSchema>;

export const RelocationResponseSchema = z.object({
  origin: z.string(),
  destination: z.string(),
  arrivalDate: IsoDateSchema,
  arrivalTime: z.string().nullable(),
  monthlyBudgetMinor: z.number().int().nullable(),
  housingStatus: HousingStatusSchema,
  housingBudgetMinor: z.number().int().nullable(),
  transportPrefs: z.array(TransportPrefSchema),
  homeLabel: z.string().nullable(),
  currency: z.string().length(3),
  onboardingCompletedAt: IsoInstantSchema.nullable(),
});
export type RelocationResponse = z.infer<typeof RelocationResponseSchema>;
