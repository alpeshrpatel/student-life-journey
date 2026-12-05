import type { DashboardResponse } from "@slj/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type JSX, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { api } from "../../lib/api.js";
import { isOnboardingRequired, useDashboard } from "../../lib/queries/use-dashboard.js";
import { invalidate } from "../../lib/query-keys.js";
import { Banner } from "../../ui/banner.js";
import { QueryBoundary } from "../../ui/query-boundary.js";
import { Skeleton } from "../../ui/skeleton.js";
import { StateBlock } from "../../ui/state-block.js";
import { useToast } from "../../ui/toast.js";
import { CountdownHero } from "./countdown-hero.js";
import { OfficialLinksCard } from "./official-links-card.js";
import { NextActionCard } from "./next-action-card.js";
import { JourneyScrubLazy } from "./journey-scrub-lazy.js";
import { PriorityList } from "./priority-list.js";

function DashboardSkeleton(): JSX.Element {
  return (
    <div className="flex flex-col gap-4 p-6">
      <Skeleton block className="w-24" />
      <Skeleton lines={2} className="w-64 max-w-full" />
      <Skeleton block className="mt-4" />
    </div>
  );
}

interface DashboardLocationState {
  justOnboarded?: boolean;
}

/** Shows "Your plan is ready." once after onboarding, then clears the router state. */
function useJustOnboarded(): boolean {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { t } = useTranslation("dashboard");
  const state = location.state as DashboardLocationState | null;
  const justOnboarded = state?.justOnboarded === true;
  const shown = useRef(false);
  useEffect(() => {
    if (!justOnboarded || shown.current) return;
    shown.current = true;
    toast.show(t("ready"));
    void navigate(location.pathname, { replace: true, state: null });
  }, [justOnboarded, toast, t, navigate, location.pathname]);
  return justOnboarded;
}

export function DashboardScreen(): JSX.Element {
  const { t } = useTranslation("dashboard");
  const query = useDashboard();
  const justOnboarded = useJustOnboarded();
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
      {(data) => <DashboardContent data={data} expandFirst={justOnboarded} />}
    </QueryBoundary>
  );
}

/** Profiles from R0 have no tasks yet; GET /plan builds the plan on first visit (S-R1-019). */
function BuildPlan(): JSX.Element {
  const { t } = useTranslation("dashboard");
  const client = useQueryClient();
  const build = useMutation({
    mutationFn: () => api.getPlan(),
    onSuccess: () => invalidate(client, "planRegenerated"),
  });
  return (
    <StateBlock
      kind="empty"
      title={t("priorities.emptyTitle")}
      message={t("priorities.noPlanBody")}
      actionLabel={t("priorities.buildPlan")}
      onAction={() => {
        build.mutate();
      }}
      busy={build.isPending}
    />
  );
}

function DashboardContent({
  data,
  expandFirst,
}: {
  data: DashboardResponse;
  expandFirst: boolean;
}): JSX.Element {
  const { t } = useTranslation("dashboard");
  const noPlan = data.openTaskCount === 0 && data.doneTaskCount === 0;
  const priorities = data.topPriorities.filter((p) => p.id !== null);
  return (
    <div className="flex max-w-xl flex-col gap-8 p-6 text-ink">
      <CountdownHero
        greetingName={data.greetingName}
        daysUntilArrival={data.daysUntilArrival}
        journeyPhase={data.journeyPhase}
        destination={data.destination}
        origin={data.origin}
        arrivalDate={data.arrivalDate}
        arrivalTime={data.arrivalTime}
      />
      {data.housingStatus === "SEARCHING" ? (
        <Banner
          tone="urgent"
          title={t("housingBanner.title")}
          action={
            <Link to="/housing" className="font-extrabold text-on-urgent-strong underline">
              {t("housingBanner.action")}
            </Link>
          }
        />
      ) : null}
      {data.nextAction === null ? null : <NextActionCard action={data.nextAction} />}
      {noPlan ? (
        <BuildPlan />
      ) : priorities.length === 0 ? (
        <section aria-labelledby="priorities-title">
          <h2
            id="priorities-title"
            className="border-b-2 border-rule pb-2 text-eyebrow font-semibold uppercase"
          >
            {t("priorities.title")}
          </h2>
          <StateBlock
            kind="empty"
            title={t("priorities.emptyTitle")}
            message={t("priorities.emptyBody")}
          />
        </section>
      ) : (
        <PriorityList items={priorities} expandFirst={expandFirst} />
      )}
      <OfficialLinksCard destination={data.destination} />
      <JourneyScrubLazy origin={data.origin} destination={data.destination} />
    </div>
  );
}
