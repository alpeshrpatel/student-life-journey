import { countryForDestination } from "@slj/domain";
import { ArrowUpRight, Phone } from "lucide-react";
import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import { SITE_URL } from "../../lib/site-url.js";
import { Photo, PhotoCredit } from "../../ui/photo.js";
import { SectionTitle } from "../guides/guide-parts.js";
import { useMoveRoute } from "../guides/move-route.js";

/** Useful links under Places: Landed's photo city guides and the local emergency number. */
export function PlacesLinks(): JSX.Element | null {
  const { t } = useTranslation("guides");
  const route = useMoveRoute();
  if (route === null) return null;
  const country = countryForDestination(route.destination);
  return (
    <section aria-labelledby="places-links" className="flex flex-col gap-3">
      <SectionTitle id="places-links">{t("places.title")}</SectionTitle>
      <a
        href={`${SITE_URL}/city-guides`}
        target="_blank"
        rel="noopener noreferrer"
        className="photo-card group relative flex min-h-28 overflow-hidden rounded-lg bg-ink text-ground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Photo
          id="transport"
          sizes="(min-width: 640px) 576px, 100vw"
          className="absolute inset-0 size-full opacity-60"
        />
        <span className="absolute inset-0 bg-linear-to-r from-ink via-ink/70 to-transparent" />
        <span className="relative flex flex-col justify-end gap-1 p-4">
          <span className="inline-flex items-center gap-1 text-title font-extrabold">
            {t("places.guides")} <ArrowUpRight size={18} aria-hidden="true" />
          </span>
          <span className="text-small text-ground/85">{t("places.guidesBody")}</span>
          <span className="sr-only">{t("opensNewTab")}</span>
        </span>
      </a>
      <PhotoCredit id="transport" className="self-end" />
      {country === null ? null : (
        <a
          href={`tel:${country.emergency}`}
          className="inline-flex min-h-11 items-center gap-2 self-start font-bold text-accent underline underline-offset-2"
        >
          <Phone size={16} aria-hidden="true" />
          {t("places.emergency", { country: country.name, number: country.emergency })}
        </a>
      )}
    </section>
  );
}
