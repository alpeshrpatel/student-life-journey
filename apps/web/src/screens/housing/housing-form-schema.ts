import type { EvaluateHousingRequest } from "@slj/contracts";
import { z } from "zod";
import { parseMoneyInput } from "../../lib/money-input.js";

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
export const AMOUNT_FIELDS = [...MONTHLY_FIELDS, ...MOVE_IN_FIELDS] as const;
export type AmountField = (typeof AMOUNT_FIELDS)[number];

export const RISK_KEYS = [
  "PAY_BEFORE_VIEWING",
  "UNTRACEABLE_PAYMENT",
  "NO_WRITTEN_LEASE",
  "PRICE_FAR_BELOW_SIMILAR",
  "PRESSURE_TO_DECIDE",
] as const;
export type RiskKey = (typeof RISK_KEYS)[number];

/** Field and form messages are keys in the `housing` locale namespace. */
const amountText = z.string();

/**
 * Every amount is the text the person typed. Rent is required and above 0; other
 * amounts may be blank (0). Built per currency and locale because parsing depends on both.
 */
export function housingFormSchema(currency: string, locale: string) {
  const shape = Object.fromEntries(AMOUNT_FIELDS.map((field) => [field, amountText])) as Record<
    AmountField,
    typeof amountText
  >;
  return z
    .object({
      label: z.string().trim().max(80, "errors.label"),
      ...shape,
      riskKeys: z.array(z.enum(RISK_KEYS)),
    })
    .superRefine((values, ctx) => {
      if (values.rent.trim() === "") {
        ctx.addIssue({ code: "custom", path: ["rent"], message: "errors.rentRequired" });
      }
      for (const field of AMOUNT_FIELDS) {
        const text = values[field];
        if (text.trim() === "") continue;
        const minor = parseMoneyInput(text, currency, locale);
        if (minor === null || (field === "rent" && minor <= 0)) {
          ctx.addIssue({ code: "custom", path: [field], message: "errors.amount" });
        }
      }
    });
}

export type HousingFormValues = z.infer<ReturnType<typeof housingFormSchema>>;

export const EMPTY_FORM: HousingFormValues = {
  label: "",
  rent: "",
  utilities: "",
  internet: "",
  transportation: "",
  laundry: "",
  recurringFees: "",
  deposit: "",
  applicationFee: "",
  connectivitySetup: "",
  furnitureSetup: "",
  initialGroceries: "",
  transportationSetup: "",
  riskKeys: [],
};

/**
 * Converts validated form values to the API request. Blank amounts are 0, except a
 * blank deposit, which becomes one month's rent and is reported in `assumed`.
 */
export function toEvaluateRequest(
  values: HousingFormValues,
  currency: string,
  locale: string,
): { request: EvaluateHousingRequest; assumed: AmountField[] } {
  const amount = (field: AmountField): number =>
    values[field].trim() === "" ? 0 : (parseMoneyInput(values[field], currency, locale) ?? 0);
  const inputs = Object.fromEntries(AMOUNT_FIELDS.map((field) => [field, amount(field)])) as Record<
    AmountField,
    number
  >;
  const assumed: AmountField[] = [];
  if (values.deposit.trim() === "") {
    inputs.deposit = inputs.rent;
    assumed.push("deposit");
  }
  return {
    request: { inputs: { currency, ...inputs }, riskKeys: [...values.riskKeys] },
    assumed,
  };
}
