import { type HousingSite, housingSitesFor, STUDENT_HOUSING_SITES } from "@slj/domain";
import { ArrowUpRight } from "lucide-react";
import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import { stagger } from "../../lib/stagger.js";
import { Photo, PhotoCredit } from "../../ui/photo.js";
import { countryName, OfficialLink, SectionTitle } from "../guides/guide-parts.js";
import { useMoveRoute } from "../guides/move-route.js";

/** "Where people look for homes": rental sites for the destination country, then student halls. */
export function HousingSites(): JSX.Element | null {
  const { t } = useTranslation("guides");
  const route = useMoveRoute();
  if (route === null) return null;
  const local = housingSitesFor(route.country);
  const name = route.country === null ? route.destination : countryName(route.country);
  return (
    <section
      id="sites"
      aria-labelledby="housing-sites"
      className="flex scroll-mt-16 flex-col gap-4"
    >
      <div className="relative isolate overflow-hidden rounded-lg bg-ink text-ground">
        <Photo
          id="homes"
          sizes="(min-width: 1120px) 1120px, 100vw"
          className="absolute inset-0 -z-10 size-full opacity-60"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-ink via-ink/75 to-ink/20" />
        <div className="flex flex-col gap-2 p-5 sm:p-6">
          <h2 id="housing-sites" className="text-title font-extrabold">
            {t("housing.title", { country: name })}
          </h2>
          <p className="max-w-xl text-small text-ground/90">{t("housing.body")}</p>
        </div>
      </div>
      <PhotoCredit id="homes" className="-mt-3 self-end" />
      {local === null ? (
        <p className="text-body text-ink-secondary">{t("housing.none")}</p>
      ) : (
        <SiteGrid sites={local.sites} />
      )}
      <SectionTitle id="housing-student">{t("housing.student")}</SectionTitle>
      <SiteGrid sites={STUDENT_HOUSING_SITES} />
      {local?.rights == null ? null : (
        <div className="flex flex-col gap-2">
          <SectionTitle id="housing-rights">{t("housing.rights")}</SectionTitle>
          <OfficialLink link={local.rights} />
        </div>
      )}
    </section>
  );
}

function SiteGrid({ sites }: { sites: readonly HousingSite[] }): JSX.Element {
  const { t } = useTranslation("guides");
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {sites.map((site, i) => (
        <li key={site.url} className="rise-in" style={stagger(i)}>
          <a
            href={site.url}
            target="_blank"
            rel="noopener noreferrer"
            className="photo-card flex min-h-16 items-center gap-3 rounded-lg border border-rule bg-surface p-3 hover:border-accent focus-visible:outline-2 focus-visible:outline-accent"
          >
            {site.logo === undefined ? (
              <span
                aria-hidden="true"
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-md bg-accent text-title font-extrabold text-on-accent"
              >
                {site.name.slice(0, 1)}
              </span>
            ) : (
              <img
                src={`/logos/${site.logo}.webp`}
                alt=""
                loading="lazy"
                className="size-10 shrink-0 rounded-md object-contain"
              />
            )}
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-bold text-ink">{site.name}</span>
              <span className="text-meta text-ink-secondary">
                {site.note} · {site.host}
              </span>
            </span>
            <ArrowUpRight size={18} aria-hidden="true" className="shrink-0 text-accent" />
            <span className="sr-only">{t("opensNewTab")}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
