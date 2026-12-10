import type { DashboardResponse } from "@slj/contracts";
import { ArrowRight } from "lucide-react";
import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

type NextAction = NonNullable<DashboardResponse["nextAction"]>;

const TARGET: Record<NextAction["screen"], string> = {
  housing: "/housing",
  places: "/places",
  tasks: "/tasks",
  visa: "/visa",
  documents: "/documents",
};

/** One solid accent block: the single next thing to do and where to do it. */
export function NextActionCard({ action }: { action: NextAction }): JSX.Element {
  const { t } = useTranslation("dashboard");
  return (
    <section
      aria-labelledby="next-action-title"
      className="flex flex-col gap-3 rounded-md bg-accent p-5 text-on-accent"
    >
      <p className="text-eyebrow font-semibold uppercase">{t("next.eyebrow")}</p>
      <h2 id="next-action-title" className="text-title font-extrabold break-words">
        {action.title}
      </h2>
      <Link
        to={TARGET[action.screen]}
        className="inline-flex h-11 items-center gap-2 self-start rounded-md bg-ground px-4 text-body font-extrabold text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-accent"
      >
        {t(`next.open.${action.screen}`)}
        <ArrowRight aria-hidden="true" size={16} />
      </Link>
    </section>
  );
}
