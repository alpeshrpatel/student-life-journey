import {
  type GuideCountry,
  ruleChangesFor,
  visaGuideFor,
  type VisaPurpose,
  type VisaRoute,
} from "@slj/domain";
import { ArrowRight, CheckCircle2, Search } from "lucide-react";
import { type JSX, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { PhotoId } from "../../content/photos.js";
import { stagger } from "../../lib/stagger.js";
import { Banner } from "../../ui/banner.js";
import { Chip, ChipGroup } from "../../ui/chip.js";
import { Photo, PhotoCredit } from "../../ui/photo.js";
import { Skeleton } from "../../ui/skeleton.js";
import {
  CountryPicker,
  countryName,
  GuideHero,
  NotAdvice,
  OfficialLink,
  SectionTitle,
} from "../guides/guide-parts.js";
import { useMoveRoute } from "../guides/move-route.js";

const PURPOSES: readonly VisaPurpose[] = ["STUDY", "WORK", "FAMILY", "VISIT"];
const PURPOSE_PHOTO: Record<VisaPurpose, PhotoId> = {
  STUDY: "study",
  WORK: "work",
  FAMILY: "family",
  VISIT: "visit",
};

/** Visa tab: the official routes for the destination, grouped by why people move. Links only. */
export function VisaScreen(): JSX.Element {
  const route = useMoveRoute();
  if (route === null) return <Skeleton lines={6} className="p-6" />;
  return (
    <VisaGuide
      initialCountry={route.country ?? "US"}
      knownDestination={route.country !== null}
      purpose={route.purpose}
      domestic={route.scope === "DOMESTIC"}
      originCode={route.originCode}
    />
  );
}

function VisaGuide({
  initialCountry,
  knownDestination,
  purpose,
  domestic,
  originCode,
}: {
  initialCountry: GuideCountry;
  knownDestination: boolean;
  purpose: VisaPurpose | null;
  domestic: boolean;
  originCode: string | null;
}): JSX.Element {
  const { t } = useTranslation("guides");
  const [code, setCode] = useState<GuideCountry>(initialCountry);
  const [group, setGroup] = useState<VisaPurpose | "ALL">(purpose ?? "ALL");
  const guide = visaGuideFor(code);
  const name = countryName(code);
  const atHome = domestic && code === initialCountry;
  const free = originCode !== null && guide?.freeMovement?.from.includes(originCode) === true;
  const routes = (guide?.routes ?? []).filter((r) => group === "ALL" || r.purposes.includes(group));
  const changes = ruleChangesFor(code);

  return (
    <div className="flex flex-col gap-8 p-4 text-ink sm:p-6">
      <GuideHero
        photo="travel"
        country={code}
        eyebrow={t("visa.eyebrow", { country: name })}
        title={
          atHome ? t("visa.titleDomestic", { country: name }) : t("visa.title", { country: name })
        }
      >
        {atHome ? t("visa.bodyDomestic") : t("visa.body")}
      </GuideHero>

      {knownDestination ? null : <Banner tone="info" title={t("visa.unknownDestination")} />}
      <CountryPicker value={code} onChange={setCode} label={t("pickCountry")} />

      {atHome ? (
        <Banner
          tone="info"
          icon={<CheckCircle2 size={18} />}
          title={t("visa.noVisaDomestic", { country: name })}
        />
      ) : null}
      {free && guide?.freeMovement !== undefined ? (
        <Banner tone="info" icon={<CheckCircle2 size={18} />} title={guide.freeMovement.note} />
      ) : null}

      {guide === null ? null : (
        <>
          <section aria-labelledby="visa-check" className="rise-in flex flex-col gap-3">
            <SectionTitle id="visa-check">{t("visa.checkTitle")}</SectionTitle>
            <div className="flex flex-col gap-3 rounded-lg border border-rule bg-surface p-4 sm:flex-row sm:items-center sm:gap-5">
              <span
                aria-hidden="true"
                className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent"
              >
                <Search size={22} />
              </span>
              <div className="flex min-w-0 flex-col gap-2">
                <p className="text-body">{t("visa.checkBody", { country: name })}</p>
                <OfficialLink link={guide.checker} />
              </div>
            </div>
          </section>

          <section aria-labelledby="visa-routes" className="flex flex-col gap-4">
            <SectionTitle id="visa-routes">{t("visa.routesTitle")}</SectionTitle>
            <ChipGroup label={t("visa.groupLabel")} role="radiogroup">
              {(["ALL", ...PURPOSES] as const).map((p) => (
                <Chip
                  key={p}
                  mode="radio"
                  selected={group === p}
                  onToggle={() => {
                    setGroup(p);
                  }}
                >
                  {t(`purpose.${p}`)}
                </Chip>
              ))}
            </ChipGroup>
            {routes.length === 0 ? (
              <p className="text-body text-ink-secondary">
                {t("visa.noRoutes", { country: name })}
              </p>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2">
                {routes.map((r, i) => (
                  <li key={r.id} className="rise-in" style={stagger(i)}>
                    <RouteCard route={r} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          {guide.afterArrival.length === 0 ? null : (
            <section aria-labelledby="visa-after" className="flex flex-col gap-3">
              <SectionTitle id="visa-after">{t("visa.afterTitle")}</SectionTitle>
              <p className="max-w-2xl text-small text-ink-secondary">{t("visa.afterBody")}</p>
              <ul className="flex flex-col gap-4">
                {guide.afterArrival.map((link) => (
                  <li key={link.url}>
                    <OfficialLink link={link} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          <Link
            to="/rules"
            className="photo-card group relative flex min-h-32 overflow-hidden rounded-lg bg-ink text-ground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Photo id="rules" className="absolute inset-0 size-full opacity-60" />
            <span className="absolute inset-0 bg-linear-to-r from-ink via-ink/70 to-transparent" />
            <span className="relative flex flex-col justify-center gap-1 p-5">
              <span className="text-eyebrow font-semibold uppercase tracking-[0.1em] text-ground/80">
                {t("visa.rulesEyebrow")}
              </span>
              <span className="text-title font-extrabold">
                {changes.length === 0
                  ? t("visa.rulesNone", { country: name })
                  : t("visa.rulesCount", { count: changes.length, country: name })}
              </span>
              <span className="inline-flex items-center gap-1 font-bold">
                {t("visa.rulesOpen")} <ArrowRight size={16} aria-hidden="true" />
              </span>
            </span>
          </Link>
          <PhotoCredit id="rules" className="-mt-6 self-end" />

          <section aria-labelledby="visa-news" className="flex flex-col gap-3">
            <SectionTitle id="visa-news">{t("visa.newsTitle")}</SectionTitle>
            <OfficialLink link={guide.news} />
          </section>
        </>
      )}
      <NotAdvice />
    </div>
  );
}

function RouteCard({ route }: { route: VisaRoute }): JSX.Element {
  const { t } = useTranslation("guides");
  const photo = PURPOSE_PHOTO[route.purposes[0] ?? "VISIT"];
  return (
    <article className="photo-card flex h-full flex-col overflow-hidden rounded-lg border border-rule bg-surface">
      <div className="relative h-32 overflow-hidden">
        <Photo id={photo} sizes="(min-width: 640px) 50vw, 100vw" className="size-full" />
        <span className="absolute start-3 top-3 flex flex-wrap gap-1">
          {route.purposes.map((p) => (
            <span
              key={p}
              className="rounded-sm bg-ink/80 px-2 py-0.5 text-meta font-bold text-ground"
            >
              {t(`purpose.${p}`)}
            </span>
          ))}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="text-title font-extrabold">{route.name}</h3>
        <p className="text-body text-ink-secondary">{route.what}</p>
        <OfficialLink link={route.link} className="mt-auto pt-2" />
        <PhotoCredit id={photo} />
      </div>
    </article>
  );
}
