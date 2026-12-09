import type { DashboardResponse } from "@slj/contracts";
import { isDocumentKey, ruleChangesFor } from "@slj/domain";
import { ArrowRight } from "lucide-react";
import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { PhotoId } from "../../content/photos.js";
import { stagger } from "../../lib/stagger.js";
import { useTasks } from "../../lib/queries/use-tasks.js";
import { Photo, PhotoCredits } from "../../ui/photo.js";
import { countryName, SectionTitle } from "../guides/guide-parts.js";
import { type MoveRoute, useRouteOf } from "../guides/move-route.js";

export interface Recommendation {
  id: string;
  to: string;
  photo: PhotoId;
  title: string;
  body: string;
}

interface Inputs {
  route: MoveRoute;
  housingStatus: DashboardResponse["housingStatus"];
  daysUntilArrival: number;
  openDocuments: number;
  /** Translates `recommend.*` keys in the guides namespace. */
  t: (key: string, vars?: Record<string, unknown>) => string;
}

/**
 * Up to four next moves, most urgent first, from what Landed knows about the route. Pure, so the
 * order can be tested: visa (international), housing (still searching), documents, the newest
 * rule change for the country, essentials near home in the last two weeks, then the plan.
 */
export function recommendations({
  route,
  housingStatus,
  daysUntilArrival,
  openDocuments,
  t,
}: Inputs): Recommendation[] {
  const country = route.country === null ? route.destination : countryName(route.country);
  const out: Recommendation[] = [];
  if (route.scope !== "DOMESTIC" && daysUntilArrival > 0) {
    out.push({
      id: "visa",
      to: "/visa",
      photo: "travel",
      title: t("recommend.visa.title", { country }),
      body: t("recommend.visa.body"),
    });
  }
  out.push(
    housingStatus === "SEARCHING"
      ? {
          id: "housing",
          to: "/housing#sites",
          photo: "homes",
          title: t("recommend.housing.title", { country }),
          body: t("recommend.housing.body"),
        }
      : {
          id: "housing",
          to: "/housing",
          photo: "housing",
          title: t("recommend.housingAny.title"),
          body: t("recommend.housingAny.body"),
        },
  );
  if (openDocuments > 0) {
    out.push({
      id: "documents",
      to: "/documents",
      photo: "documents",
      title: t("recommend.documents.title", { count: openDocuments }),
      body: t("recommend.documents.body"),
    });
  }
  const rule = ruleChangesFor(route.country).find((r) => r.status !== "BLOCKED");
  if (rule !== undefined) {
    out.push({
      id: "rule",
      to: "/rules",
      photo: "rules",
      title: t("recommend.rule.title", { title: rule.title }),
      body: t("recommend.rule.body", { country }),
    });
  }
  if (daysUntilArrival <= 14) {
    out.push({
      id: "places",
      to: "/places",
      photo: "food",
      title: t("recommend.places.title"),
      body: t("recommend.places.body"),
    });
  }
  out.push({
    id: "plan",
    to: "/plan",
    photo: "daily",
    title: t("recommend.plan.title"),
    body: t("recommend.plan.body"),
  });
  return out.slice(0, 4);
}

/** Home's "Recommended for you" rail: photo cards that scroll sideways on phones. */
export function RecommendedForYou({ data }: { data: DashboardResponse }): JSX.Element | null {
  const { t } = useTranslation("guides");
  const route = useRouteOf(data);
  const tasks = useTasks();
  if (route === null) return null;
  const openDocuments = (tasks.data?.tasks ?? []).filter(
    (task) => task.status === "OPEN" && isDocumentKey(task.templateKey),
  ).length;
  const items = recommendations({
    route,
    housingStatus: data.housingStatus,
    daysUntilArrival: data.daysUntilArrival,
    openDocuments,
    t: (key, vars) => t(key, vars ?? {}),
  });
  return (
    <section aria-labelledby="recommended-title" className="flex flex-col gap-3">
      <SectionTitle id="recommended-title">{t("recommend.title")}</SectionTitle>
      <ul
        aria-label={t("recommend.label")}
        className="snap-x-rail rail-grid-lg -mx-4 gap-3 px-4 pb-2 sm:-mx-6 sm:px-6"
      >
        {items.map((item, i) => (
          <li key={item.id} className="rise-in w-64 lg:w-auto" style={stagger(i)}>
            <Link
              to={item.to}
              className="photo-card group flex h-full flex-col overflow-hidden rounded-lg border border-rule bg-surface shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span className="relative block h-32 overflow-hidden">
                <Photo id={item.photo} sizes="256px" className="size-full" />
                <span className="absolute start-3 top-3 rounded-sm bg-accent px-2 py-0.5 text-meta font-bold text-on-accent">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </span>
              <span className="flex flex-1 flex-col gap-1 p-4">
                <span className="text-body font-extrabold text-ink">{item.title}</span>
                <span className="text-small text-ink-secondary">{item.body}</span>
                <span className="mt-auto inline-flex items-center gap-1 pt-2 text-small font-bold text-accent">
                  {t("recommend.open")}
                  <ArrowRight
                    size={16}
                    aria-hidden="true"
                    className="transition-transform duration-(--duration-base) group-hover:translate-x-1"
                  />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <PhotoCredits ids={items.map((item) => item.photo)} />
    </section>
  );
}
