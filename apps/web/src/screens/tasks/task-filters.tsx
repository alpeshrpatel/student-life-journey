import type { TaskDto } from "@slj/contracts";
import { type TaskCategory, TaskCategorySchema } from "@slj/domain";
import { SlidersHorizontal } from "lucide-react";
import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import { CATEGORY_PHOTO, photoSrc } from "../../content/photos.js";
import { cn } from "../../lib/cn.js";

export interface TaskFilterState {
  category: TaskCategory | null;
  mustDo: boolean;
}

/** Critical and high priority: the steps that hurt when they're missed. */
export const isMustDo = (task: Pick<TaskDto, "priority">): boolean =>
  task.priority === "CRITICAL" || task.priority === "HIGH";

/**
 * The filter bar on Tasks (Amar, Dec 9: "I see grouped tasks but no filter"): one chip per
 * category that has tasks, each with its photo and count, and a must-dos-only switch.
 */
export function TaskFilters({
  tasks,
  value,
  onChange,
}: {
  /** The tasks the chips count (already narrowed to To do or Completed). */
  tasks: readonly TaskDto[];
  value: TaskFilterState;
  onChange: (next: TaskFilterState) => void;
}): JSX.Element {
  const { t } = useTranslation("tasks");
  const { t: tDashboard } = useTranslation("dashboard");
  const counts = new Map<TaskCategory, number>();
  for (const task of tasks) {
    if (value.mustDo && !isMustDo(task)) continue;
    counts.set(task.category, (counts.get(task.category) ?? 0) + 1);
  }
  const present = TaskCategorySchema.options.filter(
    (c) => (counts.get(c) ?? 0) > 0 || c === value.category,
  );
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  const chip = (selected: boolean) =>
    cn(
      "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border py-1 ps-1 pe-3 text-control font-bold transition-colors duration-(--duration-fast)",
      selected
        ? "border-accent bg-selected text-on-selected"
        : "border-control text-ink hover:border-accent",
    );

  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-center gap-2 text-eyebrow font-semibold uppercase text-ink-secondary">
        <SlidersHorizontal size={14} aria-hidden="true" />
        {t("filters.title")}
      </p>
      <div
        role="radiogroup"
        aria-label={t("filters.categoryLabel")}
        className="snap-x-rail -mx-6 px-6 pb-1 lg:mx-0 lg:flex-wrap lg:px-0"
      >
        <button
          type="button"
          role="radio"
          aria-checked={value.category === null}
          onClick={() => {
            onChange({ ...value, category: null });
          }}
          className={cn(chip(value.category === null), "ps-3")}
        >
          {t("filters.all")}
          <span className="text-ink-tertiary">{total}</span>
        </button>
        {present.map((category) => (
          <button
            key={category}
            type="button"
            role="radio"
            aria-checked={value.category === category}
            onClick={() => {
              onChange({ ...value, category: value.category === category ? null : category });
            }}
            className={chip(value.category === category)}
          >
            <img
              src={photoSrc(CATEGORY_PHOTO[category], 320)}
              alt=""
              loading="lazy"
              className="size-8 rounded-full object-cover"
            />
            {tDashboard(`category.${category}`)}
            <span className="text-ink-tertiary">{counts.get(category) ?? 0}</span>
          </button>
        ))}
      </div>
      <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 self-start text-control font-bold">
        <input
          type="checkbox"
          checked={value.mustDo}
          onChange={(event) => {
            onChange({ ...value, mustDo: event.target.checked });
          }}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="relative h-6 w-11 rounded-full bg-control transition-colors duration-(--duration-fast) peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent after:absolute after:start-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-ground after:transition-transform after:duration-(--duration-fast) peer-checked:after:translate-x-5 rtl:peer-checked:after:-translate-x-5"
        />
        {t("filters.mustDo")}
      </label>
    </div>
  );
}
