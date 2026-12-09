import type { TaskDto } from "@slj/contracts";
import { ChevronDown } from "lucide-react";
import { type JSX, useId } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "../lib/cn.js";
import { formatDate } from "../lib/format.js";
import { CATEGORY_PHOTO } from "../content/photos.js";
import { Checkbox } from "./checkbox.js";
import { Photo } from "./photo.js";
import { PriorityMarker } from "./priority-marker.js";
import { Tag } from "./tag.js";

export type TaskRowTask = Pick<
  TaskDto,
  | "id"
  | "title"
  | "reason"
  | "priority"
  | "phase"
  | "status"
  | "source"
  | "estimateMinutes"
  | "dueDate"
> &
  Partial<Pick<TaskDto, "category">>;

export interface TaskRowProps {
  task: TaskRowTask;
  expanded: boolean;
  onToggleReason: () => void;
  onToggleDone: (next: "DONE" | "OPEN") => void;
  /** Optimistic update in flight (or queued offline in R2). */
  pending?: boolean;
  /** The Tasks screen shows the phase in the meta line; the Plan screen does not. */
  showPhase?: boolean;
  /** YYYY-MM-DD used for "Due today" / "Overdue"; defaults to the device's local date. */
  today?: string;
}

/** The device's local calendar date as YYYY-MM-DD. */
export function localToday(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${String(now.getFullYear())}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** One task: checkbox, priority marker and title, meta line, and the "why" panel (07 §2.3, §6). */
export function TaskRow({
  task,
  expanded,
  onToggleReason,
  onToggleDone,
  pending = false,
  showPhase = false,
  today = localToday(),
}: TaskRowProps): JSX.Element {
  const { t, i18n } = useTranslation("tasks");
  const reasonId = useId();
  const done = task.status === "DONE";
  const overdue = !done && task.dueDate !== null && task.dueDate < today;

  const meta: JSX.Element[] = [];
  if (showPhase) meta.push(<span key="phase">{t(`phase.${task.phase}`)}</span>);
  meta.push(<span key="priority">{t(`priority.${task.priority}`)}</span>);
  if (task.estimateMinutes !== null) {
    meta.push(<span key="minutes">{t("row.minutes", { count: task.estimateMinutes })}</span>);
  }
  if (!done && task.dueDate !== null) {
    meta.push(
      overdue ? (
        <span key="due" className="font-bold text-on-urgent-strong">
          {t("row.overdue")}
        </span>
      ) : (
        <span key="due">
          {task.dueDate === today
            ? t("row.dueToday")
            : t("row.due", { date: formatDate(task.dueDate, i18n.language) })}
        </span>
      ),
    );
  }
  if (task.source === "USER") meta.push(<span key="user">{t("row.addedByYou")}</span>);
  if (done) meta.push(<span key="done">{t("row.done")}</span>);

  return (
    <div
      data-task-id={task.id}
      className={cn("border-b border-rule py-2", pending && "opacity-70")}
    >
      <div className="flex items-start gap-1">
        <Checkbox
          checked={done}
          onChange={(checked) => {
            onToggleDone(checked ? "DONE" : "OPEN");
          }}
          label={
            done ? t("row.reopen", { title: task.title }) : t("row.complete", { title: task.title })
          }
          hideLabel
        />
        <div className="min-w-0 flex-1 py-2.5">
          <p className="flex items-baseline gap-2">
            <span className="relative -top-px">
              <PriorityMarker priority={task.priority} />
            </span>
            <span
              className={cn(
                "break-words text-body font-bold",
                done ? "text-ink-tertiary line-through" : "text-ink",
              )}
            >
              {task.title}
            </span>
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-1 text-meta text-ink-secondary">
            {meta.flatMap((part, i) =>
              i === 0
                ? [part]
                : [
                    <span key={`sep-${String(i)}`} aria-hidden="true">
                      ·
                    </span>,
                    part,
                  ],
            )}
            {pending ? (
              <Tag tone="outline" className="ms-2">
                {t("row.saving")}
              </Tag>
            ) : null}
          </p>
        </div>
        {task.category === undefined ? null : (
          <Photo
            id={CATEGORY_PHOTO[task.category]}
            sizes="64px"
            className={cn("mt-2 h-11 w-16 shrink-0 rounded-md", done && "opacity-50 grayscale")}
          />
        )}
        {task.reason === null ? null : (
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={reasonId}
            onClick={onToggleReason}
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center text-ink-secondary hover:text-ink"
          >
            <span className="sr-only">{t("row.why")}</span>
            <ChevronDown
              aria-hidden="true"
              size={20}
              className={cn(
                "transition-transform duration-(--duration-fast)",
                expanded && "rotate-180",
              )}
            />
          </button>
        )}
      </div>
      {task.reason !== null && expanded ? (
        <p
          id={reasonId}
          className="ms-12 mb-2 border-s-2 border-accent ps-3 text-body text-ink-secondary"
        >
          {task.reason}
        </p>
      ) : null}
    </div>
  );
}
