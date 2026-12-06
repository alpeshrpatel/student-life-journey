import type { DashboardReadiness } from "@slj/contracts";
import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import { ProgressBar } from "../../ui/progress-bar.js";

/**
 * "Life readiness": how much of the plan is done, as a number, a stage word and a bar. A planning
 * aid, so no colour changes with the score and nothing here says "behind".
 */
export function ReadinessBlock({ readiness }: { readiness: DashboardReadiness }): JSX.Element {
  const { t } = useTranslation("dashboard");
  return (
    <section
      aria-labelledby="readiness-title"
      className="flex flex-col gap-3 rounded-lg bg-ground p-5 shadow-sm ring-1 ring-rule"
    >
      <h2
        id="readiness-title"
        className="text-eyebrow font-semibold uppercase tracking-[0.1em] text-ink-secondary"
      >
        {t("readiness.title")}
      </h2>
      <p className="flex items-baseline gap-2">
        <span className="text-[3rem] leading-none font-extrabold tabular-nums text-accent">
          {readiness.score}
        </span>
        <span className="text-small text-ink-secondary">{t("readiness.outOf")}</span>
      </p>
      <p className="text-body">
        <strong className="font-extrabold">{t(`stage.${readiness.stage}`)}</strong>
        {" — "}
        {t(`stage.${readiness.stage}_meaning`)}
      </p>
      <ProgressBar value={readiness.score} label={t("readiness.barLabel")} />
      <p className="text-meta text-ink-secondary">{t("readiness.meta")}</p>
    </section>
  );
}
