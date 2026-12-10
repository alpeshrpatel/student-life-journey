import type { DashboardResponse } from "@slj/contracts";
import { isDocumentKey, ruleChangesFor, visaGuideFor } from "@slj/domain";
import { ArrowRight, Building2, FileText, Newspaper, Stamp } from "lucide-react";
import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { PhotoId } from "../../content/photos.js";
import { stagger } from "../../lib/stagger.js";
import { useTasks } from "../../lib/queries/use-tasks.js";
import { Photo, PhotoCredits } from "../../ui/photo.js";
import { SectionTitle } from "./guide-parts.js";
import { useRouteOf } from "./move-route.js";

interface KitTile {
  id: string;
  to: string;
  photo: PhotoId;
  icon: typeof Stamp;
  label: string;
  note: string;
}

/** Four photo tiles into the guide screens, each with one live fact (Home and Plan). */
export function MoveKit({
  data,
  titleId = "move-kit",
}: {
  data: DashboardResponse | undefined;
  titleId?: string;
}): JSX.Element | null {
  const { t } = useTranslation("guides");
  const route = useRouteOf(data);
  const tasks = useTasks();
  if (route === null) return null;
  const docs = (tasks.data?.tasks ?? []).filter(
    (task) => task.status !== "DISMISSED" && isDocumentKey(task.templateKey),
  );
  const ready = docs.filter((d) => d.status === "DONE").length;
  const routes = visaGuideFor(route.country)?.routes.length ?? 0;
  const rules = ruleChangesFor(route.country).length;
  const tiles: KitTile[] = [
    {
      id: "visa",
      to: "/visa",
      photo: "travel",
      icon: Stamp,
      label: t("kit.visa"),
      note:
        route.scope === "DOMESTIC" ? t("kit.visaDomestic") : t("kit.visaNote", { count: routes }),
    },
    {
      id: "documents",
      to: "/documents",
      photo: "documents",
      icon: FileText,
      label: t("kit.documents"),
      note: t("kit.documentsNote", { ready, total: docs.length }),
    },
    {
      id: "housing",
      to: "/housing#sites",
      photo: "homes",
      icon: Building2,
      label: t("kit.housing"),
      note: t("kit.housingSearching"),
    },
    {
      id: "rules",
      to: "/rules",
      photo: "rules",
      icon: Newspaper,
      label: t("kit.rules"),
      note: rules === 0 ? t("kit.rulesNone") : t("kit.rulesNote", { count: rules }),
    },
  ];
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <SectionTitle id={titleId}>{t("kit.title")}</SectionTitle>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((tile, i) => (
          <li key={tile.id} className="rise-in" style={stagger(i)}>
            <Link
              to={tile.to}
              className="photo-card group relative flex h-36 overflow-hidden rounded-lg bg-ink text-ground shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <Photo
                id={tile.photo}
                sizes="(min-width: 1024px) 25vw, 50vw"
                className="absolute inset-0 size-full opacity-75"
              />
              <span className="absolute inset-0 bg-linear-to-t from-ink via-ink/50 to-transparent" />
              <span className="relative mt-auto flex w-full flex-col gap-0.5 p-3">
                <span className="flex items-center gap-2 font-extrabold">
                  <tile.icon size={18} aria-hidden="true" />
                  {tile.label}
                  <ArrowRight
                    size={16}
                    aria-hidden="true"
                    className="ms-auto transition-transform duration-(--duration-base) group-hover:translate-x-1"
                  />
                </span>
                <span className="text-meta text-ground/85">{tile.note}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <PhotoCredits ids={tiles.map((tile) => tile.photo)} />
    </section>
  );
}
