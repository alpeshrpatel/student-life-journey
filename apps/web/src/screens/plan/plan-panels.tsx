import type { PlanResponse, TaskDto } from "@slj/contracts";
import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import { Tag } from "../../ui/tag.js";
import { TaskList } from "./task-list.js";

const doneCount = (tasks: TaskDto[]): number => tasks.filter((t) => t.status === "DONE").length;

function Progress({ done, total, label }: { done: number; total: number; label: string }) {
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-small text-ink-secondary">{label}</p>
      <div className="h-1.5 w-full bg-rule" aria-hidden="true">
        <div
          className="h-full bg-accent transition-[width] duration-(--duration-slow) ease-out motion-reduce:transition-none"
          style={{ width: `${String(percent)}%` }}
        />
      </div>
    </div>
  );
}

export function BeforePanel({ tasks }: { tasks: TaskDto[] }): JSX.Element {
  const { t } = useTranslation("plan");
  return (
    <div className="flex flex-col gap-3">
      <Progress
        done={doneCount(tasks)}
        total={tasks.length}
        label={t("before.progress", { done: doneCount(tasks), total: tasks.length })}
      />
      <TaskList tasks={tasks} />
    </div>
  );
}

export function DayPanel({
  tasks,
  lateArrival,
  arrivalTime,
}: {
  tasks: TaskDto[];
  lateArrival: boolean;
  arrivalTime: string | null;
}): JSX.Element {
  const { t } = useTranslation("plan");
  const note =
    arrivalTime === null
      ? t("day.unknown")
      : lateArrival
        ? t("day.late", { time: arrivalTime })
        : t("day.daylight", { time: arrivalTime });
  return (
    <div className="flex flex-col gap-3">
      <p className="border-s-4 border-accent bg-surface px-3 py-2 text-small font-semibold">
        {note}
      </p>
      <Progress
        done={doneCount(tasks)}
        total={tasks.length}
        label={t("day.progress", { done: doneCount(tasks), total: tasks.length })}
      />
      <TaskList tasks={tasks} ordered />
    </div>
  );
}

export function WeekPanel({
  tasks,
  currentDayIndex,
}: {
  tasks: TaskDto[];
  currentDayIndex: PlanResponse["currentDayIndex"];
}): JSX.Element {
  const { t } = useTranslation("plan");
  const days = [1, 2, 3, 4, 5, 6, 7] as const;
  const anyDay = tasks.filter((task) => task.dayIndex === null);
  return (
    <ol className="flex flex-col gap-5">
      {days.map((n) => {
        const items = tasks.filter((task) => task.dayIndex === n);
        return (
          <li key={n} aria-current={currentDayIndex === n ? "date" : undefined}>
            <h3 className="flex items-center gap-2 border-b border-rule pb-1 text-body font-extrabold">
              {t("week.dayHeading", { n, theme: t(`days.${String(n)}`) })}
              {currentDayIndex === n ? <Tag tone="accent">{t("week.today")}</Tag> : null}
            </h3>
            {items.length === 0 ? (
              <p className="py-2 text-small text-ink-secondary">{t("empty")}</p>
            ) : (
              <TaskList tasks={items} />
            )}
          </li>
        );
      })}
      {anyDay.length === 0 ? null : (
        <li>
          <h3 className="border-b border-rule pb-1 text-body font-extrabold">{t("week.anyDay")}</h3>
          <TaskList tasks={anyDay} />
        </li>
      )}
    </ol>
  );
}

export function OngoingPanel({ tasks }: { tasks: TaskDto[] }): JSX.Element {
  const { t } = useTranslation("plan");
  return tasks.length === 0 ? (
    <p className="py-2 text-small text-ink-secondary">{t("empty")}</p>
  ) : (
    <TaskList tasks={tasks} />
  );
}
