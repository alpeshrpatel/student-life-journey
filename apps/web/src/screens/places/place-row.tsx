import type { PlaceCategoryDto, SavePlaceRequest } from "@slj/contracts";
import {
  Bookmark,
  BookmarkCheck,
  Bus,
  Pill,
  ShoppingBasket,
  Stethoscope,
  WashingMachine,
} from "lucide-react";
import type { JSX, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { formatDistance } from "../../lib/format.js";
import { mapsUrl } from "../../lib/maps-link.js";
import { Button } from "../../ui/button.js";

export const CATEGORY_ICONS: Record<PlaceCategoryDto, ReactNode> = {
  GROCERY: <ShoppingBasket size={18} />,
  PHARMACY: <Pill size={18} />,
  HEALTHCARE: <Stethoscope size={18} />,
  TRANSIT: <Bus size={18} />,
  LAUNDRY: <WashingMachine size={18} />,
};

export interface PlaceRowProps {
  place: SavePlaceRequest;
  /** Shown as "~450 m"; the saved list has none. */
  distanceMeters?: number;
  saved: boolean;
  onToggle: () => void;
  units: "metric" | "imperial";
  locale: string;
}

/** One place: icon tile, name, address, distance, a save toggle and a maps link. Text only, never markup. */
export function PlaceRow(props: PlaceRowProps): JSX.Element {
  const { place, distanceMeters, saved, onToggle, units, locale } = props;
  const { t } = useTranslation("places");
  return (
    <li className="flex items-start gap-3 border-b border-rule py-3">
      <span
        aria-hidden="true"
        className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center bg-selected text-on-selected"
      >
        {CATEGORY_ICONS[place.category]}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-body font-bold break-words text-ink">{place.name}</p>
        <p className="text-small break-words text-ink-secondary">{place.address}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 text-small">
          {distanceMeters === undefined ? null : (
            <span className="text-ink-secondary">
              {t("row.distance", { distance: formatDistance(distanceMeters, units, locale) })}
            </span>
          )}
          <a
            href={mapsUrl(place)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("row.mapsLabel", { name: place.name })}
            className="inline-flex min-h-11 items-center font-semibold text-accent underline"
          >
            {t("row.maps")}
          </a>
        </div>
      </div>
      <Button
        variant="icon"
        aria-pressed={saved}
        aria-label={
          saved ? t("row.remove", { name: place.name }) : t("row.save", { name: place.name })
        }
        onClick={onToggle}
      >
        {saved ? (
          <BookmarkCheck size={18} aria-hidden="true" />
        ) : (
          <Bookmark size={18} aria-hidden="true" />
        )}
      </Button>
    </li>
  );
}
