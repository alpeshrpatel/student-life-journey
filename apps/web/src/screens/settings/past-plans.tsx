import { type JSX } from "react";
import { useTranslation } from "react-i18next";
import { formatDate } from "../../lib/format.js";
import { usePastPlans } from "../../lib/queries/use-past-plans.js";
import { Banner } from "../../ui/banner.js";
import { Skeleton } from "../../ui/skeleton.js";

/** Settings: plans kept read-only after the destination changed. */
export function PastPlans(): JSX.Element {
  const { t, i18n } = useTranslation("settings");
  const query = usePastPlans();
  return (
    <section
      aria-labelledby="settings-past"
      className="flex flex-col gap-3 border-t border-rule pt-5"
    >
      <h2 id="settings-past" className="text-title font-extrabold">
        {t("pastPlans.title")}
      </h2>
      <p className="text-small text-ink-secondary">{t("pastPlans.intro")}</p>
      {query.isPending ? <Skeleton lines={2} /> : null}
      {query.isError ? <Banner tone="urgent" role="alert" title={t("pastPlans.error")} /> : null}
      {query.data?.plans.length === 0 ? (
        <p className="text-body text-ink-secondary">{t("pastPlans.none")}</p>
      ) : null}
      <ul className="flex flex-col gap-2">
        {query.data?.plans.map((plan) => {
          const done = plan.tasks.filter((task) => task.status === "DONE").length;
          return (
            <li key={plan.id} className="rounded-md border border-rule">
              <details className="group">
                <summary className="flex min-h-11 cursor-pointer flex-col justify-center px-3 py-2 focus-visible:outline-2 focus-visible:outline-accent">
                  <span className="text-body font-semibold">
                    {t("pastPlans.summary", {
                      destination: plan.destination,
                      date: formatDate(plan.arrivalDate, i18n.language),
                    })}
                  </span>
                  <span className="text-meta text-ink-secondary">
                    {t("pastPlans.counts", { done, total: plan.tasks.length })}
                    {" · "}
                    {t("pastPlans.archived", {
                      date: formatDate(plan.archivedAt.slice(0, 10), i18n.language),
                    })}
                  </span>
                </summary>
                <ul className="flex flex-col gap-1 border-t border-rule px-3 py-2 text-small">
                  {plan.tasks.map((task, index) => (
                    <li
                      key={`${task.title}-${String(index)}`}
                      className="flex justify-between gap-3"
                    >
                      <span
                        className={task.status === "DONE" ? "text-ink-secondary line-through" : ""}
                      >
                        {task.title}
                      </span>
                      <span className="shrink-0 text-ink-secondary">
                        {t(task.status === "DONE" ? "pastPlans.done" : "pastPlans.open")}
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
