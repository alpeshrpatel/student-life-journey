import { wrapUntrusted } from "./shared/untrusted";
import { safetyRules } from "./shared/safety-rules";
import type { PromptModule } from "./types";

export interface ListingExtractVars {
  text: string;
  locale: string;
}

/** The only untrusted-input prompt that takes a paste: no user context, no history, no tools. */
export const ListingExtractPrompt: PromptModule<ListingExtractVars> = {
  id: "listing-extract",
  version: 1,
  task: "LISTING_EXTRACT",
  system: ({ locale }) =>
    `Extract rental cost fields from a housing advert. For each value copy the exact phrase from the advert as evidence. Do not calculate, convert or guess. If a field is not stated, leave it out.

Fields (amounts in major units, as written):
- rent: monthly rent
- utilities: monthly utilities, only if an amount is stated
- internet: monthly internet or wifi, only if an amount is stated
- transportation: monthly transport cost
- laundry: monthly laundry cost
- recurringFees: other monthly fees such as HOA, service charge or parking
- deposit: security deposit
- applicationFee: application or admin fee
- connectivitySetup: one-off internet set-up fee
- furnitureSetup: one-off furniture cost
- initialGroceries: one-off first groceries cost
- transportationSetup: one-off transport set-up cost

Risk signals (include only with evidence):
- PAY_BEFORE_VIEWING: asks for money before viewing
- UNTRACEABLE_PAYMENT: wire transfer, gift cards, cash only
- NO_WRITTEN_LEASE: no lease or contract
- PRICE_FAR_BELOW_SIMILAR: price looks far below similar places
- PRESSURE_TO_DECIDE: urgency pressure

${safetyRules(locale)}`,
  user: ({ text }) => wrapUntrusted(text),
};
