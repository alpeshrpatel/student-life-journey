import {
  GUIDE_COUNTRIES,
  type GuideCountry,
  linkFreshness,
  type SourceLink,
  todayInTimeZone,
  VISA_GUIDES,
} from "@slj/domain";
import { ArrowUpRight } from "lucide-react";
import type { JSX, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { PhotoId } from "../../content/photos.js";
import { cn } from "../../lib/cn.js";
import { formatDate } from "../../lib/format.js";
import { Photo, PhotoCredit } from "../../ui/photo.js";
import { SourceChip } from "../../ui/source-chip.js";
import { Flag } from "../onboarding/flag.js";

export const countryName = (code: GuideCountry): string =>
  VISA_GUIDES.find((g) => g.code === code)?.name ?? code;

/** The big photo header of a guide screen: eyebrow, the screen's one h1, a line of context. */
export function GuideHero({
  photo,
  eyebrow,
  title,
  children,
  country,
}: {
  photo: PhotoId;
  eyebrow: string;
  title: string;
  children?: ReactNode;
  country?: GuideCountry | null;
}): JSX.Element {
  return (
    <header className="flex flex-col gap-1">
      <div className="relative isolate overflow-hidden rounded-lg bg-ink text-ground shadow-md">
        <Photo
          id={photo}
          eager
          sizes="(min-width: 1120px) 1120px, 100vw"
          className="photo-drift absolute inset-0 -z-10 size-full"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-ink via-ink/70 to-ink/20" />
        <div className="flex flex-col gap-3 p-5 pt-20 sm:p-8 sm:pt-28">
          <p className="flex items-center gap-2 text-eyebrow font-semibold uppercase tracking-[0.1em] text-ground/85">
            {country == null ? null : <Flag code={country} />}
            {eyebrow}
          </p>
          <h1 className="pass-code-in text-screen font-extrabold break-words sm:max-w-[30ch]">
            {title}
          </h1>
          {children === undefined ? null : (
            <div className="max-w-2xl text-body text-ground/90">{children}</div>
          )}
        </div>
      </div>
      <PhotoCredit id={photo} className="self-end" />
    </header>
  );
}

/** A section heading in the screen's rhythm (gilt rule from the Wayfarer theme). */
export function SectionTitle({ id, children }: { id: string; children: ReactNode }): JSX.Element {
  return (
    <h2 id={id} className="border-b-2 border-rule pb-2 text-eyebrow font-semibold uppercase">
      {children}
    </h2>
  );
}

/** An official link: label, where it goes and when we last opened it. */
export function OfficialLink({
  link,
  className,
  kind = "official",
}: {
  link: SourceLink;
  className?: string;
  kind?: "official" | "explainer";
}): JSX.Element {
  const { t, i18n } = useTranslation("guides");
  const today = todayInTimeZone(Date.now(), null);
  return (
    <span className={cn("flex flex-col items-start gap-1", className)}>
      <a
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-body font-semibold text-accent underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
      >
        {link.label}
        <ArrowUpRight size={16} aria-hidden="true" />
        <span className="sr-only">{t("opensNewTab")}</span>
      </a>
      <SourceChip
        host={link.host}
        checkedOn={link.checkedAt === null ? null : formatDate(link.checkedAt, i18n.language)}
        freshness={linkFreshness(link.checkedAt, today)}
        kind={kind}
      />
    </span>
  );
}

/** Pick which country's guide to read; starts on the destination. */
export function CountryPicker({
  value,
  onChange,
  label,
}: {
  value: GuideCountry;
  onChange: (code: GuideCountry) => void;
  label: string;
}): JSX.Element {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="snap-x-rail -mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0"
    >
      {GUIDE_COUNTRIES.map((code) => {
        const selected = code === value;
        return (
          <button
            key={code}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => {
              onChange(code);
            }}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[2px] border px-3 text-control font-bold transition-colors duration-(--duration-fast)",
              selected
                ? "border-accent bg-selected text-on-selected"
                : "border-control text-ink hover:border-accent",
            )}
          >
            <Flag code={code} />
            {countryName(code)}
          </button>
        );
      })}
    </div>
  );
}

/** The line every guide screen ends with: Landed points to sources, it does not advise. */
export function NotAdvice(): JSX.Element {
  const { t } = useTranslation("guides");
  return <p className="max-w-2xl text-small text-ink-tertiary">{t("notAdvice")}</p>;
}
