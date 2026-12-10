import {
  PlaceCategorySchema,
  type EssentialPlacesResponse,
  type PlaceCategoryDto,
  type SavedPlaceDto,
  type SavePlaceRequest,
} from "@slj/contracts";
import { Bookmark } from "lucide-react";
import { type JSX, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import { formatDate } from "../../lib/format.js";
import { isSavedPlaceLimit, useTogglePlace } from "../../lib/mutations/use-save-place.js";
import { useEssentialPlaces } from "../../lib/queries/use-essential-places.js";
import { useMe } from "../../lib/queries/use-me.js";
import { useSavedPlaces } from "../../lib/queries/use-saved-places.js";
import { Banner } from "../../ui/banner.js";
import { Chip, ChipGroup } from "../../ui/chip.js";
import { LoadMore } from "../../ui/load-more.js";
import { QueryBoundary } from "../../ui/query-boundary.js";
import { Skeleton } from "../../ui/skeleton.js";
import { PlacesLinks } from "./places-links.js";
import { StateBlock } from "../../ui/state-block.js";
import { useToast } from "../../ui/toast.js";
import { CATEGORY_ICONS, PlaceRow } from "./place-row.js";

const CATEGORIES = PlaceCategorySchema.options;
/** How many places show at first; more arrive as the end of the list scrolls into view. */
const PAGE = 6;
type View = PlaceCategoryDto | "SAVED";

const toRequest = (p: SavePlaceRequest): SavePlaceRequest => ({
  provider: p.provider,
  externalId: p.externalId,
  name: p.name,
  category: p.category,
  address: p.address,
  lat: p.lat,
  lng: p.lng,
});

function ExternalLink({
  href,
  children,
}: {
  href: string;
  children?: React.ReactNode;
}): JSX.Element {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-semibold text-accent underline"
    >
      {children}
    </a>
  );
}

/** Infinite scroll over the places already fetched: six at a time, the next six on reaching the end. */
function PagedPlaces({
  total,
  label,
  more,
  render,
}: {
  total: number;
  label: string;
  more: string;
  render: (count: number) => JSX.Element[];
}): JSX.Element {
  const [count, setCount] = useState(PAGE);
  return (
    <>
      <ul aria-label={label}>{render(count)}</ul>
      {count < total ? (
        <LoadMore
          label={more}
          onMore={() => {
            setCount((n) => Math.min(total, n + PAGE));
          }}
        />
      ) : null}
    </>
  );
}

/** `/places`: the nearest essentials, honestly labelled, with a way to keep the ones you will use. */
export function PlacesScreen(): JSX.Element {
  const { t, i18n } = useTranslation("places");
  const [params, setParams] = useSearchParams();
  const raw = params.get("category");
  const view: View = raw === "SAVED" ? "SAVED" : (CATEGORIES.find((c) => c === raw) ?? "GROCERY");
  const category = view === "SAVED" ? null : view;
  const essential = useEssentialPlaces(category);
  const savedQuery = useSavedPlaces();
  const me = useMe();
  const toggle = useTogglePlace();
  const toast = useToast();
  const units = me.data?.profile.units ?? "metric";
  const locale = i18n.language;
  const saved = savedQuery.data?.places ?? [];
  const savedFor = (p: SavePlaceRequest): SavedPlaceDto | undefined =>
    saved.find((s) => s.provider === p.provider && s.externalId === p.externalId);

  const onToggle = (place: SavePlaceRequest) => {
    const existing = savedFor(place);
    toggle.mutate(
      { place: toRequest(place), saved: existing },
      {
        onSuccess: () => toast.show(t(existing === undefined ? "toast.saved" : "toast.removed")),
        onError: (error) =>
          toast.show(t(isSavedPlaceLimit(error) ? "toast.limit" : "toast.failed")),
      },
    );
  };

  const row = (place: SavePlaceRequest, distanceMeters?: number) => (
    <PlaceRow
      key={`${place.provider}:${place.externalId}`}
      place={place}
      {...(distanceMeters === undefined ? {} : { distanceMeters })}
      saved={savedFor(place) !== undefined}
      onToggle={() => onToggle(place)}
      units={units}
      locale={locale}
    />
  );

  const savedList = (items: SavedPlaceDto[]) => (
    <ul aria-label={t("savedHeading")}>{items.map((p) => row(p))}</ul>
  );

  const body = (data: EssentialPlacesResponse): JSX.Element => {
    if (data.status === "no_location") {
      return (
        <div className="flex flex-col gap-3">
          <StateBlock kind="empty" title={t("states.noLocation")} />
          <Link
            to="/settings"
            className="inline-flex min-h-11 items-center font-semibold text-accent underline"
          >
            {t("states.updateDestination")}
          </Link>
        </div>
      );
    }
    if (data.status === "unavailable") {
      const fallback = saved.filter((p) => p.category === data.category);
      return (
        <div className="flex flex-col gap-3">
          <Banner tone="info" title={t("states.busy")} />
          {fallback.length > 0 ? (
            savedList(fallback)
          ) : (
            <StateBlock
              kind="empty"
              title={t("states.noResults")}
              message={t("states.noResultsHint")}
            />
          )}
        </div>
      );
    }
    if (data.places.length === 0) {
      return (
        <StateBlock
          kind="empty"
          title={t("states.noResults")}
          message={t("states.noResultsHint")}
        />
      );
    }
    return (
      <PagedPlaces
        key={data.category}
        total={data.places.length}
        label={t("list", { category: t(`categories.${data.category}`) })}
        more={t("more")}
        render={(count) => data.places.slice(0, count).map((p) => row(p, p.distanceMeters))}
      />
    );
  };

  const data = essential.data;
  const nearLabel = data?.nearLabel ?? null;
  return (
    <div className="flex flex-col gap-4 p-6 text-ink">
      <header className="flex flex-col gap-1">
        <h1 className="text-screen font-extrabold">{t("title")}</h1>
        {nearLabel === null ? null : (
          <p className="text-meta text-ink-secondary">{t("near", { label: nearLabel })}</p>
        )}
      </header>
      {data?.demo === true ? <Banner tone="info" title={t("demo")} /> : null}
      <ChipGroup label={t("categories.label")} role="radiogroup">
        {CATEGORIES.map((c) => (
          <Chip
            key={c}
            mode="radio"
            selected={view === c}
            icon={CATEGORY_ICONS[c]}
            onToggle={() => setParams({ category: c }, { replace: true })}
          >
            {t(`categories.${c}`)}
          </Chip>
        ))}
        <Chip
          mode="radio"
          selected={view === "SAVED"}
          icon={<Bookmark size={18} />}
          onToggle={() => setParams({ category: "SAVED" }, { replace: true })}
        >
          {t("categories.SAVED")}
        </Chip>
      </ChipGroup>

      {view === "SAVED" ? (
        <QueryBoundary
          query={savedQuery}
          skeleton={<Skeleton lines={3} block />}
          errorTitle={t("states.loadError")}
          loadingLabel={t("states.loading")}
          isEmpty={(d) => d.places.length === 0}
          empty={<StateBlock kind="empty" title={t("states.savedEmpty")} />}
        >
          {(d) => savedList(d.places)}
        </QueryBoundary>
      ) : (
        <QueryBoundary
          query={essential}
          skeleton={<Skeleton lines={3} block />}
          errorTitle={t("states.loadError")}
          loadingLabel={t("states.loading")}
        >
          {body}
        </QueryBoundary>
      )}

      {data?.source != null && view !== "SAVED" ? (
        <footer className="flex flex-col gap-1 border-t border-rule pt-3 text-meta text-ink-secondary">
          <p>
            {t("source", {
              source: data.source,
              date: data.fetchedAt === null ? "" : formatDate(data.fetchedAt.slice(0, 10), locale),
            })}
          </p>
          {data.demo ? null : (
            <p>
              <Trans
                t={t}
                i18nKey="credit"
                components={{
                  geoapify: <ExternalLink href="https://www.geoapify.com/" />,
                  osm: <ExternalLink href="https://www.openstreetmap.org/copyright" />,
                }}
              />
            </p>
          )}
        </footer>
      ) : null}
      <PlacesLinks />
    </div>
  );
}
