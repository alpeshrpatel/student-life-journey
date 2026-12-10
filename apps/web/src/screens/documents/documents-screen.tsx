import type { TaskDto } from "@slj/contracts";
import { isDocumentKey, visaGuideFor } from "@slj/domain";
import { CloudUpload, Copy, FolderLock } from "lucide-react";
import { type JSX, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { CATEGORY_PHOTO } from "../../content/photos.js";
import { stagger } from "../../lib/stagger.js";
import { useSetTaskStatus } from "../../lib/mutations/use-set-task-status.js";
import { useTasks } from "../../lib/queries/use-tasks.js";
import { PhotoCredits } from "../../ui/photo.js";
import { ProgressBar } from "../../ui/progress-bar.js";
import { QueryBoundary } from "../../ui/query-boundary.js";
import { Skeleton } from "../../ui/skeleton.js";
import { StateBlock } from "../../ui/state-block.js";
import { TaskRow } from "../../ui/task-row.js";
import { GuideHero, NotAdvice, OfficialLink, SectionTitle } from "../guides/guide-parts.js";
import { useMoveRoute } from "../guides/move-route.js";

/** Documents tab: the papers in the plan (`docs.` steps), ticked off like tasks. */
export function DocumentsScreen(): JSX.Element {
  const { t } = useTranslation("guides");
  const query = useTasks();
  return (
    <div className="flex flex-col gap-8 p-4 text-ink sm:p-6">
      <QueryBoundary
        query={query}
        skeleton={<Skeleton lines={6} />}
        errorTitle={t("docs.errorTitle")}
        errorMessage={t("docs.errorBody")}
        loadingLabel={t("docs.loading")}
      >
        {(data) => (
          <DocumentsList
            documents={data.tasks.filter(
              (task) => task.status !== "DISMISSED" && isDocumentKey(task.templateKey),
            )}
          />
        )}
      </QueryBoundary>
      <NotAdvice />
    </div>
  );
}

function DocumentsList({ documents }: { documents: TaskDto[] }): JSX.Element {
  const { t } = useTranslation("guides");
  const route = useMoveRoute();
  const setStatus = useSetTaskStatus();
  const [expanded, setExpanded] = useState<string | null>(null);
  const ready = documents.filter((d) => d.status === "DONE").length;
  const pendingId = setStatus.isPending ? setStatus.variables.id : null;
  const guide = visaGuideFor(route?.country ?? null);
  const open = documents.filter((d) => d.status === "OPEN");
  const done = documents.filter((d) => d.status === "DONE");

  return (
    <>
      <GuideHero
        photo="documents"
        country={route?.country ?? null}
        eyebrow={t("docs.eyebrow")}
        title={
          documents.length === 0
            ? t("docs.titleEmpty")
            : t("docs.title", { ready, total: documents.length })
        }
      >
        {t("docs.body")}
      </GuideHero>

      {documents.length === 0 ? (
        <StateBlock kind="empty" title={t("docs.emptyTitle")} message={t("docs.emptyBody")} />
      ) : (
        <section aria-labelledby="docs-list" className="flex flex-col gap-4">
          <SectionTitle id="docs-list">{t("docs.listTitle")}</SectionTitle>
          <ProgressBar
            value={(ready / documents.length) * 100}
            label={t("docs.progress", { ready, total: documents.length })}
            showValue
          />
          <ul>
            {[...open, ...done].map((task, i) => (
              <li key={task.id} className="rise-in" style={stagger(i)}>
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
              </li>
            ))}
          </ul>
          <PhotoCredits ids={documents.map((d) => CATEGORY_PHOTO[d.category])} />
        </section>
      )}

      <section aria-labelledby="docs-tips" className="flex flex-col gap-3">
        <SectionTitle id="docs-tips">{t("docs.tipsTitle")}</SectionTitle>
        <ul className="grid gap-3 sm:grid-cols-3">
          {(
            [
              ["copies", Copy],
              ["cloud", CloudUpload],
              ["carry", FolderLock],
            ] as const
          ).map(([key, Icon], i) => (
            <li
              key={key}
              className="rise-in flex gap-3 rounded-lg border border-rule bg-surface p-4"
              style={stagger(i)}
            >
              <Icon size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-accent" />
              <span className="text-body">{t(`docs.tip.${key}`)}</span>
            </li>
          ))}
        </ul>
      </section>

      {guide === null ? null : (
        <section aria-labelledby="docs-official" className="flex flex-col gap-3">
          <SectionTitle id="docs-official">
            {t("docs.officialTitle", { country: guide.name })}
          </SectionTitle>
          <ul className="flex flex-col gap-4">
            {[guide.checker, ...guide.afterArrival].map((link) => (
              <li key={link.url}>
                <OfficialLink link={link} />
              </li>
            ))}
          </ul>
          <Link to="/visa" className="font-bold text-accent underline underline-offset-2">
            {t("docs.toVisa")}
          </Link>
        </section>
      )}
    </>
  );
}
