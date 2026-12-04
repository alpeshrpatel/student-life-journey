import { toMajor, type CostFlag, type HousingEvaluation } from "@slj/domain";

export type FormatAmount = (minor: number, currency: string) => string;

/** Formats minor units with the locale's currency style. Every amount in the text comes from the evaluation. */
export function amountFormatter(locale: string): FormatAmount {
  return (minor, currency) => {
    try {
      return new Intl.NumberFormat(locale, { style: "currency", currency }).format(
        toMajor(minor, currency),
      );
    } catch {
      return `${toMajor(minor, currency)} ${currency}`;
    }
  };
}

export const FLAG_TIPS: Record<CostFlag, string> = {
  DEPOSIT_OVER_TWO_RENTS:
    "The deposit is more than two months of rent. Ask what it covers and when it is returned.",
  UTILITIES_ZERO:
    "Utilities are entered as zero. Ask whether they are included or billed separately.",
  RENT_OVER_HALF_BUDGET:
    "Rent alone is over half of your monthly budget, which leaves little room for other costs.",
  HIGH_RECURRING_FEES: "Recurring fees are high. Ask for a written list of every monthly fee.",
  MOVE_IN_OVER_THREE_BUDGETS:
    "The move-in total is more than three times your monthly budget. Plan how you will cover it.",
};

export function explainEvaluation(
  evaluation: HousingEvaluation,
  housingBudgetMinor: number | null,
  formatAmount: FormatAmount,
): { explanation: string; tips: string[] } {
  const cur = evaluation.currency;
  const monthly = formatAmount(evaluation.monthly.totalMinor, cur);
  const parts: string[] = [];
  if (
    evaluation.verdict === "UNKNOWN" ||
    housingBudgetMinor === null ||
    housingBudgetMinor === 0 ||
    evaluation.budgetUsedPct === null
  ) {
    parts.push(
      `This place costs ${monthly} a month. Add a housing budget in Settings to get a verdict.`,
    );
  } else {
    const budget = formatAmount(housingBudgetMinor, cur);
    let line = `This place costs ${monthly} a month, ${evaluation.budgetUsedPct}% of your housing budget of ${budget}`;
    line +=
      evaluation.overByMinor !== null
        ? `: ${formatAmount(evaluation.overByMinor, cur)} over your housing budget.`
        : ".";
    parts.push(line);
  }
  parts.push(`Move-in payments add up to ${formatAmount(evaluation.moveIn.totalMinor, cur)}.`);
  if (evaluation.rough) parts.push("These numbers are rough estimates.");
  return {
    explanation: parts.join(" "),
    tips: evaluation.flags.slice(0, 4).map((f) => FLAG_TIPS[f]),
  };
}
