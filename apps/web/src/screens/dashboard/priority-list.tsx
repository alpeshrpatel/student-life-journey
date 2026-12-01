import type { DashboardPriority } from "@slj/contracts";
import { type JSX, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSetTaskStatus } from "../../lib/mutations/use-set-task-status.js";
import { TaskRow, type TaskRowTask } from "../../ui/task-row.js";

/** Dashboard priorities carry fewer fields than a task; fill the rest for the row. */
function toRowTask(item: DashboardPriority & { id: string }): TaskRowTask {
  return {
    id: item.id,
    title: item.title,
    reason: item.reason === "" ? null : item.reason,
    priority: item.priority,
    phase: "BEFORE_ARRIVAL", // not shown on the dashboard (showPhase off)
    status: "OPEN",
    source: item.key === item.id ? "USER" : "BASELINE",
    estimateMinutes: item.estimateMinutes,
    dueDate: null,
  };
}

export interface PriorityListProps {
  items: DashboardPriority[];
  /** Expand the first row's reason (right after onboarding). */
  expandFirst?: boolean;
}

/** "Top priorities": up to four task rows, one reason panel open at a time. */
export function PriorityList({ items, expandFirst = false }: PriorityListProps): JSX.Element {
  const { t } = useTranslation("dashboard");
  const setStatus = useSetTaskStatus();
  const rows = items.filter((item): item is DashboardPriority & { id: string } => item.id !== null);
  const [expanded, setExpanded] = useState<string | null>(
    expandFirst ? (rows[0]?.id ?? null) : null,
  );
  const pendingId = setStatus.isPending ? setStatus.variables.id : null;

  return (
    <section aria-labelledby="priorities-title">
      <h2
        id="priorities-title"
        className="border-b-2 border-rule pb-2 text-eyebrow font-semibold uppercase"
      >
        {t("priorities.title")}
      </h2>
      <ul>
        {rows.map((item) => (
          <li key={item.id}>
            <TaskRow
              task={toRowTask(item)}
              expanded={expanded === item.id}
              pending={pendingId === item.id}
              onToggleReason={() => {
                setExpanded((current) => (current === item.id ? null : item.id));
              }}
              onToggleDone={(status) => {
                setStatus.mutate({ id: item.id, status, title: item.title });
              }}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
