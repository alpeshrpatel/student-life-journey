import type { TaskDto } from "@slj/contracts";
import { type JSX, useState } from "react";
import { useSetTaskStatus } from "../../lib/mutations/use-set-task-status.js";
import { Reveal } from "../../ui/reveal.js";
import { TaskRow } from "../../ui/task-row.js";

/** A list of task rows with the shared "why" panel and optimistic completing (same as Home). */
export function TaskList({
  tasks,
  ordered = false,
}: {
  tasks: TaskDto[];
  ordered?: boolean;
}): JSX.Element {
  const setStatus = useSetTaskStatus();
  const [expanded, setExpanded] = useState<string | null>(null);
  const pendingId = setStatus.isPending ? setStatus.variables.id : null;
  const List = ordered ? "ol" : "ul";
  return (
    <List className={ordered ? "list-none" : undefined}>
      {tasks.map((task, index) => (
        <li key={task.id} className="flex items-start gap-1">
          {ordered ? (
            <span
              aria-hidden="true"
              className="mt-3 w-6 shrink-0 text-end text-meta font-bold text-ink-secondary"
            >
              {index + 1}
            </span>
          ) : null}
          <div className="min-w-0 flex-1">
            <Reveal delay={Math.min(index, 4) * 40}>
              <TaskRow
                task={task}
                expanded={expanded === task.id}
                pending={pendingId === task.id}
                onToggleReason={() => {
                  setExpanded((current) => (current === task.id ? null : task.id));
                }}
                onToggleDone={(status) => {
                  setStatus.mutate({ id: task.id, status, title: task.title });
                }}
              />
            </Reveal>
          </div>
        </li>
      ))}
    </List>
  );
}
