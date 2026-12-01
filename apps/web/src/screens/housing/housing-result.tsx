import type { HousingEvaluation, HousingExplanation } from "@slj/contracts";
import { ArrowRight } from "lucide-react";
import { forwardRef, type JSX } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { formatMoney } from "../../lib/format.js";
import { Banner } from "../../ui/banner.js";
import { Skeleton } from "../../ui/skeleton.js";
import { Tag } from "../../ui/tag.js";
import type { AmountField } from "./housing-form-schema.js";

export interface HousingResultProps {
  evaluation: HousingEvaluation;
  explanation: HousingExplanation | null;
  explanationLoading: boolean;
  assumed: AmountField[];
  housingBudgetMinor: number | null;
  locale: string;
}

type Line = HousingEvaluation["monthly"]["lines"][number];

function Breakdown(props: {
  title: string;
  lines: Line[];
  totalMinor: number;
  currency: string;
  locale: string;
  assumed: AmountField[];
  firstIsRent?: boolean;
}): JSX.Element {
  const { t } = useTranslation("housing");
  const money = (minor: number) => formatMoney(minor, props.currency, props.locale);
  return (
    <section className="flex flex-col gap-2">
      <h3 className="border-b-2 border-rule pb-2 text-eyebrow font-semibold uppercase">
        {props.title}
      </h3>
      <dl className="flex flex-col">
        {props.lines.map((line, index) => {
          const isFirstRent = props.firstIsRent === true && index === 0;
          const label = isFirstRent ? t("result.firstMonthRent") : t(`field.${line.field}`);
          const showDash = line.amountMinor === 0 && line.field !== "rent";
          return (
            <div
              key={`${line.field}-${String(index)}`}
              className="flex items-baseline justify-between gap-3 border-b border-rule py-2 text-small"
            >
              <dt className="flex items-center gap-2 text-ink-secondary">
                {label}
                {!isFirstRent && props.assumed.includes(line.field) ? (
                  <Tag tone="outline">{t("result.assumed")}</Tag>
                ) : null}
              </dt>
              <dd className="font-semibold tabular-nums">
                {showDash ? "—" : money(line.amountMinor)}
              </dd>
            </div>
          );
        })}
        <div className="flex items-baseline justify-between gap-3 pt-3">
          <dt className="text-body font-bold">{t("result.total")}</dt>
          <dd className="text-figure font-extrabold tabular-nums">{money(props.totalMinor)}</dd>
        </div>
      </dl>
    </section>
  );
}

/** The answer to "can I afford this place?": words first, then the numbers, warnings and disclaimer. */
export const HousingResult = forwardRef<HTMLHeadingElement, HousingResultProps>(
  function HousingResult(
    { evaluation, explanation, explanationLoading, assumed, housingBudgetMinor, locale },
    headingRef,
  ): JSX.Element {
    const { t } = useTranslation("housing");
    const money = (minor: number) => formatMoney(minor, evaluation.currency, locale);
    const verdictWords = t(`result.verdict.${evaluation.verdict}`);
    const budget = housingBudgetMinor === null ? null : money(housingBudgetMinor);

    let verdictLine: JSX.Element | null = null;
    if (
      evaluation.verdict === "COMPATIBLE" &&
      budget !== null &&
      evaluation.budgetUsedPct !== null
    ) {
      verdictLine = <>{t("result.pctOfBudget", { pct: evaluation.budgetUsedPct, budget })}</>;
    } else if (
      (evaluation.verdict === "TIGHT" || evaluation.verdict === "OVER") &&
      budget !== null &&
      evaluation.overByMinor !== null
    ) {
      verdictLine = <>{t("result.overBudget", { over: money(evaluation.overByMinor), budget })}</>;
    } else if (evaluation.verdict === "UNKNOWN") {
      verdictLine = (
        <Link to="/settings" className="font-bold underline underline-offset-2">
          {t("result.addBudget")}
        </Link>
      );
    }

    return (
      <div className="flex flex-col gap-6">
        <h2 ref={headingRef} tabIndex={-1} className="scroll-mt-20 text-title font-extrabold">
          {t("result.heading")}
        </h2>
        <span className="sr-only" role="status">
          {t("result.announce", {
            verdict: verdictWords,
            total: money(evaluation.monthly.totalMinor),
          })}
        </span>

        <Banner
          tone={evaluation.verdict === "TIGHT" || evaluation.verdict === "OVER" ? "urgent" : "info"}
          role="note"
          title={verdictWords}
        >
          {verdictLine}
        </Banner>

        <Breakdown
          title={t("result.monthlyTitle")}
          lines={evaluation.monthly.lines}
          totalMinor={evaluation.monthly.totalMinor}
          currency={evaluation.currency}
          locale={locale}
          assumed={assumed}
        />
        <Breakdown
          title={t("result.moveInTitle")}
          lines={evaluation.moveIn.lines}
          totalMinor={evaluation.moveIn.totalMinor}
          currency={evaluation.currency}
          locale={locale}
          assumed={assumed}
          firstIsRent
        />

        {evaluation.flags.length === 0 ? null : (
          <section className="flex flex-col gap-2">
            <h3 className="border-b-2 border-rule pb-2 text-eyebrow font-semibold uppercase">
              {t("result.flagsTitle")}
            </h3>
            <ul className="flex list-disc flex-col gap-1 ps-5 text-small">
              {evaluation.flags.map((flag) => (
                <li key={flag}>{t(`result.flag.${flag}`)}</li>
              ))}
            </ul>
          </section>
        )}

        {evaluation.riskWarning === null ? null : (
          <Banner tone="urgent" role="alert" title={evaluation.riskWarning} />
        )}

        {explanation === null && !explanationLoading ? null : (
          <section className="flex flex-col gap-2">
            <h3 className="text-eyebrow font-semibold uppercase text-ink-secondary">
              {t("result.explanation")}
            </h3>
            {explanation === null ? (
              <Skeleton lines={2} />
            ) : (
              <>
                <p className="text-body">{explanation.text}</p>
                {explanation.tips.length === 0 ? null : (
                  <ul className="flex flex-col gap-1">
                    {explanation.tips.map((tip) => (
                      <li key={tip} className="flex gap-2 text-small">
                        <ArrowRight aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {explanation.source === "ai" ? (
                  <p className="text-meta text-ink-secondary">{t("result.writtenWithAi")}</p>
                ) : null}
              </>
            )}
          </section>
        )}

        <p className="border-t border-rule pt-3 text-meta text-ink-secondary">
          {t("result.disclaimer")}
        </p>
      </div>
    );
  },
);
