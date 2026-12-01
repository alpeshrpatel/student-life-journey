import type { JSX } from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { formatMoney } from "../../lib/format.js";
import { useDashboard } from "../../lib/queries/use-dashboard.js";
import { QueryBoundary } from "../../ui/query-boundary.js";
import { Skeleton } from "../../ui/skeleton.js";
import { StateBlock } from "../../ui/state-block.js";
import { HousingForm, type HousingResultPayload } from "./housing-form.js";

/** `/housing`: type the numbers from any listing, get the real monthly and move-in cost. */
export function HousingScreen(): JSX.Element {
  const { t, i18n } = useTranslation("housing");
  const dashboard = useDashboard();
  const [result, setResult] = useState<HousingResultPayload | null>(null);
  const locale = i18n.language;

  return (
    <div className="flex flex-col gap-6 p-6 text-ink">
      <header className="flex flex-col gap-2 border-b-2 border-rule pb-4">
        <h1 className="text-screen font-extrabold">{t("title")}</h1>
        {dashboard.data === undefined ? null : (
          <p className="max-w-2xl text-body text-ink-secondary">
            {dashboard.data.housingBudgetMinor === null
              ? t("promiseNoBudget")
              : t("promise", {
                  budget: formatMoney(
                    dashboard.data.housingBudgetMinor,
                    dashboard.data.currency,
                    locale,
                  ),
                })}
          </p>
        )}
      </header>
      <QueryBoundary
        query={dashboard}
        skeleton={<Skeleton lines={6} />}
        errorTitle={t("error.title", { ns: "dashboard" })}
        errorMessage={t("error.body", { ns: "dashboard" })}
      >
        {(data) => (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <HousingForm currency={data.currency} onResult={setResult} />
            <section aria-label={t("title")} className="flex flex-col gap-4">
              {result === null ? (
                <StateBlock kind="empty" title={t("empty")} />
              ) : (
                <p className="text-title font-extrabold">
                  {t("minimalTotal", {
                    total: formatMoney(
                      result.response.evaluation.monthly.totalMinor,
                      result.response.evaluation.currency,
                      locale,
                    ),
                  })}
                </p>
              )}
            </section>
          </div>
        )}
      </QueryBoundary>
    </div>
  );
}
