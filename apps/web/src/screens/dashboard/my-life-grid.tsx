import type { DashboardReadiness } from "@slj/contracts";
import {
  Bus,
  Coffee,
  HeartPulse,
  House,
  type LucideIcon,
  Plane,
  ShieldCheck,
  Utensils,
  Wallet,
  Wifi,
} from "lucide-react";
import type { CSSProperties, JSX } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { cn } from "../../lib/cn.js";
import { ProgressBar } from "../../ui/progress-bar.js";

const ICON: Record<DashboardReadiness["categories"][number]["category"], LucideIcon> = {
  TRAVEL: Plane,
  HOUSING: House,
  CONNECTIVITY: Wifi,
  FOOD: Utensils,
  TRANSPORT: Bus,
  MONEY: Wallet,
  SAFETY: ShieldCheck,
  HEALTH: HeartPulse,
  DAILY_LIVING: Coffee,
};

/** "My life": nine parts of a move, each a link to the tasks of that part. */
export function MyLifeGrid({ readiness }: { readiness: DashboardReadiness }): JSX.Element {
  const { t } = useTranslation("dashboard");
  return (
    <section aria-labelledby="my-life-title" className="flex flex-col gap-3">
      <h2
        id="my-life-title"
        className="border-b-2 border-rule pb-2 text-eyebrow font-semibold uppercase"
      >
        {t("myLife.title")}
      </h2>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
        {readiness.categories.map((cell, index) => {
          const label = t(`category.${cell.category}`);
          const empty = cell.total === 0;
          const Icon = ICON[cell.category];
          return (
            <li key={cell.category} className="rise-in" style={{ "--i": index } as CSSProperties}>
              <Link
                to={`/tasks?category=${cell.category}`}
                aria-label={t(empty ? "myLife.cellLabelEmpty" : "myLife.cellLabel", {
                  label,
                  done: cell.done,
                  total: cell.total,
                })}
                className={cn(
                  "flex h-full min-h-24 flex-col justify-between gap-2 rounded-md bg-ground p-3 ring-1 ring-rule transition-[box-shadow,transform] duration-(--duration-fast) hover:-translate-y-px hover:ring-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:hover:translate-y-0",
                  empty && "text-ink-secondary",
                )}
              >
                <span className="flex items-center gap-2 text-small font-extrabold">
                  <Icon size={16} aria-hidden="true" className="shrink-0 text-accent" />
                  <span className="min-w-0 break-words">{label}</span>
                </span>
                <span className="text-meta text-ink-secondary">
                  {empty
                    ? t("myLife.noTasks")
                    : t("myLife.progress", { done: cell.done, total: cell.total })}
                </span>
                <ProgressBar
                  size="sm"
                  value={cell.percent ?? 0}
                  label={t("myLife.barLabel", { label })}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
