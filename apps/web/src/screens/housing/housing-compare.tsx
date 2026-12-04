import type { HousingOptionDto } from "@slj/contracts";
import { type JSX } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "../../lib/cn.js";
import { formatMoney } from "../../lib/format.js";
import { StateBlock } from "../../ui/state-block.js";
import { recommend } from "./compare-recommendation.js";

export const MAX_COMPARED = 3;

export interface HousingCompareProps {
  options: HousingOptionDto[];
  /** The person's current currency; options saved in another one are shown but not ranked. */
  currency: string;
  housingBudgetMinor: number | null;
  locale: string;
}

const METER_TONE = {
  COMPATIBLE: "bg-accent",
  TIGHT: "bg-urgent",
  OVER: "bg-urgent",
  UNKNOWN: "bg-marker-muted",
} as const;

/** Side-by-side numbers for the saved places, with one deterministic sentence on top. */
export function HousingCompare({
  options,
  currency,
  housingBudgetMinor,
  locale,
}: HousingCompareProps): JSX.Element {
  const { t } = useTranslation("housing");
  if (options.length < 2) {
    return <StateBlock kind="empty" title={t("compare.needTwo")} />;
  }
  const shown = [...options]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, MAX_COMPARED)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const money = (minor: number, code: string) => formatMoney(minor, code, locale);
  const comparable = shown.filter((o) => o.evaluation.currency === currency);
  const rec = recommend(shown, currency, (minor) => money(minor, currency));

  const monthly = (o: HousingOptionDto) => o.evaluation.monthly.totalMinor;
  const moveIn = (o: HousingOptionDto) => o.evaluation.moveIn.totalMinor;
  const headroom = (o: HousingOptionDto): number | null =>
    housingBudgetMinor === null ? null : housingBudgetMinor - monthly(o);
  const best = (values: (number | null)[], pick: "min" | "max"): number | null => {
    const nums = values.filter((v): v is number => v !== null);
    if (comparable.length < 2 || nums.length === 0) return null;
    return pick === "min" ? Math.min(...nums) : Math.max(...nums);
  };
  const bestMonthly = best(comparable.map(monthly), "min");
  const bestMoveIn = best(comparable.map(moveIn), "min");
  const bestHeadroom = best(comparable.map(headroom), "max");
  const isComparable = (o: HousingOptionDto) => o.evaluation.currency === currency;

  const cell = (
    o: HousingOptionDto,
    index: number,
    content: string,
    bestMark: { isBest: boolean; text: string } | null = null,
  ) => (
    <td
      key={o.id}
      style={{ "--i": index } as React.CSSProperties}
      className={cn(
        "rise-in border-b border-rule px-3 py-3 align-top tabular-nums",
        bestMark?.isBest === true && "font-extrabold",
      )}
    >
      {content}
      {bestMark?.isBest === true ? (
        <>
          {" "}
          <span className="text-meta font-semibold">{bestMark.text}</span>
        </>
      ) : null}
    </td>
  );
  const rowHead = (key: string) => (
    <th scope="row" className="border-b border-rule px-3 py-3 text-start text-small font-semibold">
      {t(`compare.rows.${key}`)}
    </th>
  );

  return (
    <section aria-label={t("compare.title")} className="flex flex-col gap-4">
      {rec === null ? null : (
        <p className="rise-in border-s-4 border-accent ps-3 text-body font-bold">
          {t(`compare.rec.${rec.key}`, rec.vars)}
        </p>
      )}
      {options.length > MAX_COMPARED ? (
        <p className="text-meta text-ink-secondary">
          {t("compare.moreThanThree", { count: options.length })}
        </p>
      ) : null}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem] border-collapse text-start text-small">
          <caption className="sr-only">{t("compare.caption")}</caption>
          <thead>
            <tr>
              <td className="border-b-2 border-rule" />
              {shown.map((o, index) => {
                const pct =
                  housingBudgetMinor === null || housingBudgetMinor === 0
                    ? 0
                    : Math.min(monthly(o) / housingBudgetMinor, 1.3) / 1.3;
                return (
                  <th
                    key={o.id}
                    scope="col"
                    style={{ "--i": index } as React.CSSProperties}
                    className="rise-in border-b-2 border-rule px-3 pb-3 text-start align-bottom"
                  >
                    <span className="block text-body font-extrabold break-words">{o.label}</span>
                    {!isComparable(o) ? (
                      <span className="block text-meta font-normal text-ink-secondary">
                        {t("compare.otherCurrency", { currency: o.evaluation.currency })}
                      </span>
                    ) : null}
                    <span aria-hidden="true" className="mt-2 block h-1.5 bg-track">
                      <span
                        className={cn("meter-fill block h-full", METER_TONE[o.evaluation.verdict])}
                        style={
                          {
                            width: `${String(Math.round(pct * 100))}%`,
                            "--i": index,
                          } as React.CSSProperties
                        }
                      />
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            <tr>
              {rowHead("monthly")}
              {shown.map((o, i) =>
                cell(o, i, money(monthly(o), o.evaluation.currency), {
                  isBest: isComparable(o) && monthly(o) === bestMonthly,
                  text: t("compare.lowest"),
                }),
              )}
            </tr>
            <tr>
              {rowHead("moveIn")}
              {shown.map((o, i) =>
                cell(o, i, money(moveIn(o), o.evaluation.currency), {
                  isBest: isComparable(o) && moveIn(o) === bestMoveIn,
                  text: t("compare.lowest"),
                }),
              )}
            </tr>
            <tr>
              {rowHead("verdict")}
              {shown.map((o, i) => cell(o, i, t(`result.verdict.${o.evaluation.verdict}`)))}
            </tr>
            <tr>
              {rowHead("headroom")}
              {shown.map((o, i) => {
                const room = headroom(o);
                const text =
                  room === null
                    ? "—"
                    : room < 0
                      ? t("compare.over", { amount: money(-room, o.evaluation.currency) })
                      : money(room, o.evaluation.currency);
                return cell(o, i, text, {
                  isBest: isComparable(o) && room !== null && room === bestHeadroom,
                  text: t("compare.mostHeadroom"),
                });
              })}
            </tr>
            <tr>
              {rowHead("internet")}
              {shown.map((o, i) => {
                const line = o.evaluation.monthly.lines.find((l) => l.field === "internet");
                const amount = line?.amountMinor ?? 0;
                return cell(
                  o,
                  i,
                  amount === 0 ? t("compare.notIncluded") : money(amount, o.evaluation.currency),
                );
              })}
            </tr>
            <tr>
              {rowHead("flags")}
              {shown.map((o, i) =>
                cell(o, i, o.riskKeys.length === 0 ? t("compare.none") : String(o.riskKeys.length)),
              )}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="border-t border-rule pt-3 text-meta text-ink-secondary">
        {t("result.disclaimer")}
      </p>
    </section>
  );
}
