import { isDocumentKey, TaskCategorySchema } from "@slj/domain";
import type { TaskDto } from "@slj/contracts";
import { type JSX, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { CATEGORY_PHOTO } from "../../content/photos.js";
import { cn } from "../../lib/cn.js";
import { useScrollSpy } from "../../lib/use-scroll-spy.js";
import { useSetTaskStatus } from "../../lib/mutations/use-set-task-status.js";
import { useDashboard } from "../../lib/queries/use-dashboard.js";
import { useTasks } from "../../lib/queries/use-tasks.js";
import { Button } from "../../ui/button.js";
import { Photo, PhotoCredits } from "../../ui/photo.js";
import { QueryBoundary } from "../../ui/query-boundary.js";
import { Reveal } from "../../ui/reveal.js";
import { ScrollProgress } from "../../ui/scroll-progress.js";
import { SegmentedControl } from "../../ui/segmented-control.js";
import { Skeleton } from "../../ui/skeleton.js";
import { StateBlock } from "../../ui/state-block.js";
import { TaskRow } from "../../ui/task-row.js";
import { AddTaskForm } from "./add-task-form.js";
import { isMustDo, TaskFilters } from "./task-filters.js";

const PHASES = ["BEFORE_ARRIVAL", "FIRST_24_HOURS", "FIRST_7_DAYS", "ONGOING"] as const;
type Phase = (typeof PHASES)[number];
type Filter = "OPEN" | "DONE";

/** The plan phase each journey phase focuses on (07 §2.5). */
const FOCUS: Record<string, Phase> = {
  PRE_ARRIVAL: "BEFORE_ARRIVAL",
  ARRIVAL_DAY: "FIRST_24_HOURS",
  FIRST_WEEK: "FIRST_7_DAYS",
  SETTLING: "ONGOING",
};

function TasksSkeleton(): JSX.Element {
  return (
    <div className="flex flex-col gap-4 py-4">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} lines={2} />
      ))}
    </div>
  );
}

export function TasksScreen(): JSX.Element {
  const { t } = useTranslation("tasks");
  const { t: tDashboard } = useTranslation("dashboard");
  const query = useTasks();
  const dashboard = useDashboard();
  const [filter, setFilter] = useState<Filter>("OPEN");
  // `?category=HOUSING` (the Dashboard's "My life" cells) narrows the groups to one category.
  const [params, setParams] = useSearchParams();
  const parsedCategory = TaskCategorySchema.safeParse(params.get("category"));
  const category = parsedCategory.success ? parsedCategory.data : null;
  const [adding, setAdding] = useState(false);
  const addButton = useRef<HTMLButtonElement>(null);
  const [mustDo, setMustDo] = useState(false);
  // Papers to gather live on the Documents tab, so the to-do list stays short.
  const todos = (query.data?.tasks ?? []).filter((task) => !isDocumentKey(task.templateKey));
  const documents = (query.data?.tasks ?? []).filter(
    (task) => task.status === "OPEN" && isDocumentKey(task.templateKey),
  ).length;
  const matches = (task: TaskDto) =>
    (category === null || task.category === category) && (!mustDo || isMustDo(task));
  const tasks = todos.filter(matches);
  const open = todos.filter((task) => task.status === "OPEN").length;
  const done = todos.filter((task) => task.status === "DONE").length;
  const focus = FOCUS[dashboard.data?.journeyPhase ?? "PRE_ARRIVAL"] ?? "BEFORE_ARRIVAL";

  return (
    <div className="flex max-w-xl flex-col gap-6 p-6 text-ink">
      <ScrollProgress />
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-screen font-extrabold">{t("title")}</h1>
          {query.data === undefined ? null : (
            <p className="text-meta text-ink-secondary">{t("counts", { open, done })}</p>
          )}
        </div>
        <Button
          ref={addButton}
          variant="secondary"
          aria-expanded={adding}
          onClick={() => {
            setAdding((value) => !value);
          }}
        >
          {t("add.open")}
        </Button>
      </header>
      {category === null ? null : (
        <p className="flex items-center gap-2 text-small">
          <span className="rounded-full bg-selected px-3 py-1 font-semibold text-on-selected">
            {t("categoryFilter.showing", { category: tDashboard(`category.${category}`) })}
          </span>
          <button
            type="button"
            aria-label={t("categoryFilter.clearLabel", {
              category: tDashboard(`category.${category}`),
            })}
            onClick={() => {
              setParams({}, { replace: true });
            }}
            className="min-h-11 px-2 font-semibold text-accent underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            {t("categoryFilter.clear")}
          </button>
        </p>
      )}
      {adding ? (
        <AddTaskForm
          onClose={() => {
            setAdding(false);
            addButton.current?.focus();
          }}
        />
      ) : null}
      {documents === 0 ? null : (
        <Link
          to="/documents"
          className="photo-card group relative flex min-h-20 items-center overflow-hidden rounded-lg bg-ink text-ground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Photo id="documents" className="absolute inset-0 size-full opacity-55" />
          <span className="absolute inset-0 bg-linear-to-r from-ink via-ink/70 to-transparent" />
          <span className="relative flex w-full items-center justify-between gap-3 p-4">
            <span className="flex flex-col">
              <span className="text-title font-extrabold">
                {t("documents.title", { count: documents })}
              </span>
              <span className="text-small text-ground/85">{t("documents.body")}</span>
            </span>
            <ArrowRight size={20} aria-hidden="true" />
          </span>
        </Link>
      )}
      <SegmentedControl<Filter>
        label={t("filter.label")}
        options={[
          { value: "OPEN", label: t("filter.open") },
          { value: "DONE", label: t("filter.done") },
        ]}
        value={filter}
        onChange={setFilter}
      />
      <QueryBoundary
        query={query}
        skeleton={<TasksSkeleton />}
        errorTitle={t("error.title")}
        errorMessage={t("error.body")}
        loadingLabel={t("loading")}
      >
        {() => (
          <>
            <TaskFilters
              tasks={todos.filter((task) => task.status === filter)}
              value={{ category, mustDo }}
              onChange={(next) => {
                setMustDo(next.mustDo);
                if (next.category !== category) {
                  setParams(next.category === null ? {} : { category: next.category }, {
                    replace: true,
                  });
                }
              }}
            />
            <TaskGroups tasks={tasks} filter={filter} focus={focus} />
            <PhotoCredits
              ids={tasks
                .filter((task) => task.status === filter)
                .map((task) => CATEGORY_PHOTO[task.category])}
            />
          </>
        )}
      </QueryBoundary>
    </div>
  );
}

function TaskGroups({
  tasks,
  filter,
  focus,
}: {
  tasks: TaskDto[];
  filter: Filter;
  focus: Phase;
}): JSX.Element {
  const { t } = useTranslation("tasks");
  const visible = tasks.filter((task) => task.status === filter);
  if (visible.length === 0) {
    return (
      <StateBlock kind="empty" title={filter === "OPEN" ? t("empty.open") : t("empty.done")} />
    );
  }
  const focusIndex = PHASES.indexOf(focus);
  const present = PHASES.filter((phase) => visible.some((task) => task.phase === phase));
  return (
    <div className="flex flex-col gap-6">
      <PhaseNav phases={present} visible={visible} />
      {PHASES.map((phase, index) => {
        const items = visible.filter((task) => task.phase === phase);
        if (items.length === 0) return null;
        return (
          <PhaseGroup
            key={`${filter}-${phase}`}
            phase={phase}
            items={items}
            collapsed={filter === "OPEN" && index > focusIndex}
          />
        );
      })}
    </div>
  );
}

/** Sticky jump bar: the phase being read is marked (scroll spy), and a tap scrolls to a phase. */
function PhaseNav({
  phases,
  visible,
}: {
  phases: Phase[];
  visible: TaskDto[];
}): JSX.Element | null {
  const { t } = useTranslation("tasks");
  const ids = phases.map((phase) => `tasks-phase-${phase}`);
  const active = useScrollSpy(ids);
  if (phases.length < 2) return null;
  return (
    <nav
      aria-label={t("jump.label")}
      className="snap-x-rail sticky top-0 z-30 -mx-6 bg-ground/90 px-6 py-2 backdrop-blur"
    >
      {phases.map((phase) => {
        const id = `tasks-phase-${phase}`;
        const current = active === id;
        return (
          <button
            key={phase}
            type="button"
            aria-current={current ? "true" : undefined}
            onClick={() => {
              document.getElementById(id)?.scrollIntoView?.({ block: "start" });
            }}
            className={cn(
              "min-h-11 rounded-md border px-3 text-meta font-bold transition-colors",
              current
                ? "border-accent bg-accent text-on-accent"
                : "border-control text-ink-secondary hover:text-ink",
            )}
          >
            {t(`phase.${phase}`)}{" "}
            <span aria-hidden="true">{visible.filter((task) => task.phase === phase).length}</span>
          </button>
        );
      })}
    </nav>
  );
}

function PhaseGroup({
  phase,
  items,
  collapsed: startCollapsed,
}: {
  phase: Phase;
  items: TaskDto[];
  collapsed: boolean;
}): JSX.Element {
  const { t } = useTranslation("tasks");
  const setStatus = useSetTaskStatus();
  const [collapsed, setCollapsed] = useState(startCollapsed);
  const [expanded, setExpanded] = useState<string | null>(null);
  const headingId = `tasks-phase-${phase}`;
  const listId = `${headingId}-list`;
  const pendingId = setStatus.isPending ? setStatus.variables.id : null;

  return (
    <section aria-labelledby={headingId} className="scroll-mt-16">
      <h2
        id={headingId}
        className="flex items-baseline justify-between border-b-2 border-rule pb-2 text-eyebrow font-semibold uppercase"
      >
        <span>{t(`phase.${phase}`)}</span>
        <span className="text-ink-secondary">
          <span className="sr-only">{t("group.countSeparator")}</span>
          {items.length}
        </span>
      </h2>
      {collapsed ? (
        <button
          type="button"
          aria-expanded={false}
          aria-controls={listId}
          onClick={() => {
            setCollapsed(false);
          }}
          className="min-h-11 py-2 text-body font-bold text-accent"
        >
          {t("group.show", { count: items.length })}
        </button>
      ) : (
        <ul id={listId}>
          {items.map((task, index) => (
            <li key={task.id}>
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
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
