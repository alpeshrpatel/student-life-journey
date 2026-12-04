import type { HousingOptionDto } from "@slj/contracts";

export interface Recommendation {
  /** Key under `compare.rec` in the housing locale file. */
  key: "allRisky" | "onlyClean" | "lowest" | "allOver";
  vars: Record<string, string>;
}

/**
 * The one sentence above the compare table. Pure rules over the saved numbers (no model, no
 * "quality" judgement). `format` renders money; options in another currency are left out.
 * Ties go to the option saved first.
 */
export function recommend(
  options: HousingOptionDto[],
  currency: string,
  format: (minor: number) => string,
): Recommendation | null {
  const eligible = options
    .filter((o) => o.evaluation.currency === currency)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  if (eligible.length === 0) return null;

  if (eligible.every((o) => o.riskKeys.length > 0)) return { key: "allRisky", vars: {} };

  const clean = eligible.filter((o) => o.riskKeys.length === 0);
  const [onlyClean] = clean;
  if (clean.length === 1 && onlyClean !== undefined && onlyClean.evaluation.verdict !== "OVER") {
    return { key: "onlyClean", vars: { label: onlyClean.label } };
  }

  const cheapest = (list: HousingOptionDto[]): HousingOptionDto | undefined =>
    list.reduce<HousingOptionDto | undefined>(
      (best, o) =>
        best === undefined || o.evaluation.monthly.totalMinor < best.evaluation.monthly.totalMinor
          ? o
          : best,
      undefined,
    );
  const withinBudget = eligible.filter((o) => o.evaluation.verdict !== "OVER");
  const winner = cheapest(withinBudget);
  if (winner !== undefined) {
    return {
      key: "lowest",
      vars: { label: winner.label, amount: format(winner.evaluation.monthly.totalMinor) },
    };
  }
  const closest = cheapest(eligible);
  return { key: "allOver", vars: { label: closest?.label ?? "" } };
}
