import { z } from "zod";

export const MONTHLY_FIELDS = [
  "rent",
  "utilities",
  "internet",
  "transportation",
  "laundry",
  "recurringFees",
] as const;

export const MOVE_IN_FIELDS = [
  "deposit",
  "applicationFee",
  "connectivitySetup",
  "furnitureSetup",
  "initialGroceries",
  "transportationSetup",
] as const;

export const HousingFieldSchema = z.enum([...MONTHLY_FIELDS, ...MOVE_IN_FIELDS]);
export type HousingField = z.infer<typeof HousingFieldSchema>;

const minor = z.number().int().min(0).max(100_000_000_00);

/** Every amount is in MINOR units of `currency`. */
export const HousingInputsSchema = z.object({
  currency: z.string().regex(/^[A-Z]{3}$/),
  rent: minor,
  utilities: minor,
  internet: minor,
  transportation: minor,
  laundry: minor,
  recurringFees: minor,
  deposit: minor,
  applicationFee: minor,
  connectivitySetup: minor,
  furnitureSetup: minor,
  initialGroceries: minor,
  transportationSetup: minor,
});
export type HousingInputs = z.infer<typeof HousingInputsSchema>;

export interface CostLine {
  field: HousingField;
  amountMinor: number;
}

export interface CostBreakdown {
  totalMinor: number;
  lines: CostLine[];
}
