import type { DashboardPriority, DashboardResponse } from "@slj/contracts";
import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import { Navigate } from "react-router";
import { cn } from "../../lib/cn.js";
import { isOnboardingRequired, useDashboard } from "../../lib/queries/use-dashboard.js";
import { QueryBoundary } from "../../ui/query-boundary.js";
import { Skeleton } from "../../ui/skeleton.js";
import { CountdownHero } from "./countdown-hero.js";

const MARKER: Record<DashboardPriority["priority"], string> = {
  CRITICAL: "border border-urgent-edge bg-urgent",
  HIGH: "bg-ink",
  MEDIUM: "bg-marker-muted",
  LOW: "border border-marker-muted",
};

function PriorityRow({ item }: { item: DashboardPriority }): JSX.Element {
  const { t } = useTranslation("dashboard");
  return (
    <li className="flex gap-3 border-b border-rule py-4">
      <span className={cn("mt-1.5 size-2 shrink-0", MARKER[item.priority])} aria-hidden="true" />
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="text-body font-semibold break-words">{item.title}</h3>
        <p className="text-meta text-ink-secondary">{t(`priority.${item.priority}`)}</p>
        <p className="text-small text-ink-secondary">{item.reason}</p>
      </div>
    </li>
  );
}

function DashboardSkeleton(): JSX.Element {
  return (
    <div className="flex flex-col gap-4 p-6">
      <Skeleton block className="w-24" />
      <Skeleton lines={2} className="w-64 max-w-full" />
      <Skeleton block className="mt-4" />
    </div>
  );
}

export function DashboardScreen(): JSX.Element {
  const { t } = useTranslation("dashboard");
  const query = useDashboard();
  if (isOnboardingRequired(query.error)) {
    return <Navigate to="/onboarding" replace />;
  }
  return (
    <QueryBoundary
      query={query}
      skeleton={<DashboardSkeleton />}
      errorTitle={t("error.title")}
      errorMessage={t("error.body")}
      loadingLabel={t("loading")}
    >
      {(data) => <DashboardContent data={data} />}
    </QueryBoundary>
  );
}

function DashboardContent({ data }: { data: DashboardResponse }): JSX.Element {
  const { t } = useTranslation("dashboard");
  return (
    <div className="flex max-w-xl flex-col gap-8 p-6 text-ink">
      <CountdownHero
        greetingName={data.greetingName}
        daysUntilArrival={data.daysUntilArrival}
        destination={data.destination}
        origin={data.origin}
        arrivalDate={data.arrivalDate}
        arrivalTime={data.arrivalTime}
      />
      <section aria-labelledby="priorities-title">
        <h2
          id="priorities-title"
          className="border-b-2 border-rule pb-2 text-eyebrow font-semibold uppercase"
        >
          {t("priorities.title")}
        </h2>
        {data.topPriorities.length === 0 ? (
          <div className="flex flex-col gap-1 py-4">
            <p className="text-body font-semibold">{t("priorities.emptyTitle")}</p>
            <p className="text-small text-ink-secondary">{t("priorities.emptyBody")}</p>
          </div>
        ) : (
          <ul>
            {data.topPriorities.map((item) => (
              <PriorityRow key={item.key} item={item} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
