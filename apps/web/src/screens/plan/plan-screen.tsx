import type { PlanResponse } from "@slj/contracts";
import { RefreshCw } from "lucide-react";
import { type JSX, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { useRegeneratePlan } from "../../lib/mutations/use-regenerate-plan.js";
import { useOnline } from "../../lib/offline/use-online.js";
import { useDashboard } from "../../lib/queries/use-dashboard.js";
import { usePlan } from "../../lib/queries/use-plan.js";
import { Button } from "../../ui/button.js";
import { MoveKit } from "../guides/move-kit.js";
import { QueryBoundary } from "../../ui/query-boundary.js";
import { SegmentedControl } from "../../ui/segmented-control.js";
import { Skeleton } from "../../ui/skeleton.js";
import { BeforePanel, DayPanel, OngoingPanel, WeekPanel } from "./plan-panels.js";

const TABS = ["before", "day", "week", "ongoing"] as const;
type Tab = (typeof TABS)[number];

const PHASE_OF: Record<Tab, "BEFORE_ARRIVAL" | "FIRST_24_HOURS" | "FIRST_7_DAYS" | "ONGOING"> = {
  before: "BEFORE_ARRIVAL",
  day: "FIRST_24_HOURS",
  week: "FIRST_7_DAYS",
  ongoing: "ONGOING",
};

const TAB_FOR_JOURNEY: Record<PlanResponse["journeyPhase"], Tab> = {
  PRE_ARRIVAL: "before",
  ARRIVAL_DAY: "day",
  FIRST_WEEK: "week",
  SETTLING: "ongoing",
};

function PlanSkeleton(): JSX.Element {
  return (
    <div className="flex flex-col gap-4 py-2">
      <Skeleton lines={3} />
      <Skeleton lines={2} />
      <Skeleton lines={2} />
    </div>
  );
}

function PlanBody({ plan }: { plan: PlanResponse }): JSX.Element {
  const { t } = useTranslation("plan");
  const dashboard = useDashboard();
  const [params, setParams] = useSearchParams();
  const requested = params.get("phase");
  const tab: Tab = TABS.find((value) => value === requested) ?? TAB_FOR_JOURNEY[plan.journeyPhase];
  const tasks = plan.tasks.filter((task) => task.phase === PHASE_OF[tab]);
  const arrivalTime = dashboard.data?.arrivalTime ?? null;

  return (
    <div className="flex flex-col gap-5">
      <section
        aria-labelledby="plan-summary"
        className="border-t-2 border-ink bg-surface px-4 py-3"
      >
        <h2 id="plan-summary" className="text-eyebrow font-semibold uppercase text-ink-secondary">
          {t("summary.label", { version: plan.version })}
        </h2>
        <p className="mt-1 text-body">{plan.summary}</p>
        <p className="mt-2 text-meta text-ink-secondary">
          {t("summary.basis")}
          {plan.enhanced ? ` · ${t("summary.enhanced")}` : ""}
        </p>
      </section>

      <SegmentedControl<Tab>
        variant="tabs"
        idBase="plan"
        label={t("tabs.label")}
        hideLabel
        options={TABS.map((value) => ({ value, label: t(`tabs.${value}`) }))}
        value={tab}
        onChange={(value) => {
          setParams({ phase: value }, { replace: true });
        }}
      />

      <div
        key={tab}
        role="tabpanel"
        id={`plan-panel-${tab}`}
        aria-labelledby={`plan-tab-${tab}`}
        tabIndex={0}
        className="page-in focus-visible:outline-2 focus-visible:outline-accent"
      >
        {tab === "before" ? <BeforePanel tasks={tasks} /> : null}
        {tab === "day" ? (
          <DayPanel tasks={tasks} lateArrival={plan.lateArrival} arrivalTime={arrivalTime} />
        ) : null}
        {tab === "week" ? <WeekPanel tasks={tasks} currentDayIndex={plan.currentDayIndex} /> : null}
        {tab === "ongoing" ? <OngoingPanel tasks={tasks} /> : null}
      </div>

      <p className="border-t border-rule pt-3 text-meta text-ink-secondary">{t("footer")}</p>
    </div>
  );
}

/** `/plan`: the whole journey in four phases, with the week laid out day by day. */
export function PlanScreen(): JSX.Element {
  const { t } = useTranslation("plan");
  const query = usePlan();
  const dashboard = useDashboard();
  const regenerate = useRegeneratePlan();
  const online = useOnline();
  const { refetch } = query;
  const enhanced = query.data?.enhanced;

  // The AI rewrite lands a few seconds after the plan is built: look once, not in a loop.
  useEffect(() => {
    if (enhanced !== false) return;
    const timer = setTimeout(() => void refetch(), 8_000);
    return () => clearTimeout(timer);
  }, [enhanced, refetch]);

  return (
    <div className="flex max-w-xl flex-col gap-5 p-6 text-ink">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-screen font-extrabold">{t("title")}</h1>
        <div className="flex flex-col items-end gap-1">
          <Button
            variant="secondary"
            loading={regenerate.isPending}
            loadingLabel={t("regenerate.pending")}
            disabled={!online || query.data === undefined}
            iconStart={<RefreshCw size={16} strokeWidth={2} aria-hidden="true" />}
            onClick={() => {
              regenerate.mutate();
            }}
          >
            {t("regenerate.action")}
          </Button>
          {online ? null : (
            <span className="text-meta text-ink-secondary">{t("regenerate.needsConnection")}</span>
          )}
        </div>
      </header>
      <QueryBoundary
        query={query}
        skeleton={<PlanSkeleton />}
        errorTitle={t("error.title")}
        errorMessage={t("error.body")}
        loadingLabel={t("loading")}
      >
        {(plan) => <PlanBody plan={plan} />}
      </QueryBoundary>
      <MoveKit data={dashboard.data} titleId="plan-move-kit" />
    </div>
  );
}
