import { countryForDestination } from "@slj/domain";
import { Phone } from "lucide-react";
import { type JSX, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { CATEGORY_PHOTO } from "../../content/photos.js";
import { Photo, PhotoCredit } from "../../ui/photo.js";

const FIELDS = ["address", "transfer", "mobile"] as const;
type FieldKey = (typeof FIELDS)[number];
type Notes = Record<FieldKey, string>;

/** One device-only record per arrival date; nothing here is sent to the server. */
const storageKey = (arrivalDate: string): string => `slj.arrivalDay.${arrivalDate}`;

function load(arrivalDate: string): Notes {
  const empty: Notes = { address: "", transfer: "", mobile: "" };
  try {
    const saved = JSON.parse(
      localStorage.getItem(storageKey(arrivalDate)) ?? "{}",
    ) as Partial<Notes>;
    return { ...empty, ...Object.fromEntries(FIELDS.map((k) => [k, String(saved[k] ?? "")])) };
  } catch {
    return empty; // blocked or corrupt storage: start blank
  }
}

/** True on arrival day and the day before: the window where this card is useful. */
export function isArrivalWindow(daysUntilArrival: number): boolean {
  return daysUntilArrival === 0 || daysUntilArrival === 1;
}

/**
 * Landing-day card (IDEA G11): the emergency number, three notes to have to hand with a flat
 * battery in mind (first-night address, transfer, mobile plan), and a way into the 24-hour list.
 * The notes stay on this device.
 */
export function ArrivalDayCard(props: { destination: string; arrivalDate: string }): JSX.Element {
  const { t } = useTranslation("dashboard");
  const country = countryForDestination(props.destination);
  const [notes, setNotes] = useState<Notes>(() => load(props.arrivalDate));

  const change = (key: FieldKey, value: string): void => {
    const next = { ...notes, [key]: value };
    setNotes(next);
    try {
      localStorage.setItem(storageKey(props.arrivalDate), JSON.stringify(next));
    } catch {
      // Storage full or blocked: the note still shows until the page closes.
    }
  };

  return (
    <section
      aria-labelledby="arrival-title"
      className="rise-in grid overflow-hidden rounded-lg bg-surface md:grid-cols-[14rem_minmax(0,1fr)]"
    >
      <div className="relative min-h-32 md:min-h-full">
        <Photo id={CATEGORY_PHOTO.TRAVEL} sizes="224px" className="absolute inset-0 size-full" />
      </div>
      <div className="flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-1">
          <h2 id="arrival-title" className="text-title font-extrabold">
            {t("arrival.title", { city: props.destination })}
          </h2>
          <p className="max-w-2xl text-small text-ink-secondary">{t("arrival.body")}</p>
        </div>
        {country === null ? null : (
          <a
            href={`tel:${/\d+/.exec(country.emergency)?.[0] ?? ""}`}
            className="inline-flex min-h-11 items-center gap-3 self-start rounded-md bg-urgent-tint px-4 py-2 font-extrabold text-on-urgent focus-visible:outline-2 focus-visible:outline-accent"
          >
            <Phone size={18} aria-hidden="true" />
            {t("arrival.emergency", { number: country.emergency })}
          </a>
        )}
        <div className="grid gap-3 sm:grid-cols-3">
          {FIELDS.map((key) => (
            <div key={key} className="flex flex-col gap-1">
              <label htmlFor={`arrival-${key}`} className="text-meta text-ink-secondary">
                {t(`arrival.${key}`)}
              </label>
              <textarea
                id={`arrival-${key}`}
                rows={3}
                maxLength={300}
                value={notes[key]}
                placeholder={t(`arrival.${key}Hint`)}
                onChange={(event) => {
                  change(key, event.target.value);
                }}
                className="min-h-20 rounded-md border border-control bg-ground p-2 text-body focus-visible:outline-2 focus-visible:outline-accent"
              />
            </div>
          ))}
        </div>
        <p className="text-meta text-ink-secondary">{t("arrival.private")}</p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/plan"
            className="inline-flex min-h-11 items-center font-extrabold text-accent underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
          >
            {t("arrival.plan")}
          </Link>
          <PhotoCredit id={CATEGORY_PHOTO.TRAVEL} />
        </div>
      </div>
    </section>
  );
}
