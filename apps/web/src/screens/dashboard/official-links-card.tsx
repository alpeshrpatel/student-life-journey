import { countryForDestination, linkFreshness, todayInTimeZone } from "@slj/domain";
import { type JSX } from "react";
import { useTranslation } from "react-i18next";
import { formatDate } from "../../lib/format.js";
import { SourceChip } from "../../ui/source-chip.js";

/** Links to official sites for the destination country, each with where it comes from. Never figures. */
export function OfficialLinksCard({ destination }: { destination: string }): JSX.Element | null {
  const { t, i18n } = useTranslation("dashboard");
  const country = countryForDestination(destination);
  if (country === null) return null;
  const today = todayInTimeZone(Date.now(), null);
  return (
    <section aria-labelledby="official-title" className="rise-in flex flex-col gap-3">
      <h2
        id="official-title"
        className="border-b-2 border-rule pb-2 text-eyebrow font-semibold uppercase"
      >
        {t("officialLinks.title", { country: country.name })}
      </h2>
      <p className="max-w-2xl text-small text-ink-secondary">{t("officialLinks.body")}</p>
      <ul className="flex flex-col gap-3">
        {country.links.map((link) => (
          <li key={link.url} className="flex flex-col items-start gap-1">
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-body font-semibold text-accent underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
            >
              {link.label}
              <span className="sr-only">{t("officialLinks.open")}</span>
            </a>
            <SourceChip
              host={link.host}
              checkedOn={link.checkedAt === null ? null : formatDate(link.checkedAt, i18n.language)}
              freshness={linkFreshness(link.checkedAt, today)}
            />
          </li>
        ))}
      </ul>
      <p className="text-small text-ink-secondary">
        {t("officialLinks.emergency", { number: country.emergency })}
      </p>
    </section>
  );
}
