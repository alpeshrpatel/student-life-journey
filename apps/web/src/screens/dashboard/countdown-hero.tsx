import { Plane } from "lucide-react";
import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "../../lib/cn.js";
import { firstName, formatDate, greetingKey } from "../../lib/format.js";
import { photoSrc } from "../onboarding/destinations.js";
import { Flag } from "../onboarding/flag.js";
import { placeInfo } from "../onboarding/place-info.js";

export interface CountdownHeroProps {
  greetingName: string | null;
  daysUntilArrival: number;
  /** Picks the line; defaults to one derived from `daysUntilArrival`. */
  journeyPhase?: "PRE_ARRIVAL" | "ARRIVAL_DAY" | "FIRST_WEEK" | "SETTLING";
  destination: string;
  origin: string;
  arrivalDate: string;
  arrivalTime: string | null;
}

/**
 * The one bold moment of the dashboard: the destination's photo, the countdown as one `<h1>`
 * sentence with a large numeral, and the route as airport codes. Places outside the twelve
 * photo tiles get the same layout on a plain dark ground.
 */
export function CountdownHero(props: CountdownHeroProps): JSX.Element {
  const { t, i18n } = useTranslation("dashboard");
  const { t: tCommon } = useTranslation();
  const { daysUntilArrival, destination: city } = props;

  const greeting = tCommon(greetingKey(new Date().getHours()));
  const name = firstName(props.greetingName);
  const from = placeInfo(props.origin);
  const to = placeInfo(props.destination);

  const phase =
    props.journeyPhase ??
    (daysUntilArrival > 0 ? "PRE_ARRIVAL" : daysUntilArrival === 0 ? "ARRIVAL_DAY" : "FIRST_WEEK");
  let count: number | null = null;
  let sentence: string;
  if (phase === "PRE_ARRIVAL") {
    count = daysUntilArrival;
    sentence = t("hero.before", { count, city });
  } else if (phase === "ARRIVAL_DAY") {
    sentence = t("hero.today", { city });
  } else {
    // Day 1 is the arrival date (GLOSSARY "Day index").
    count = 1 - daysUntilArrival;
    sentence = t("hero.after", { count, city });
  }

  // The numeral is styled inside the sentence, so the heading still reads as one line of text.
  const numeral = count === null ? null : String(count);
  const at = numeral === null ? -1 : sentence.indexOf(numeral);
  const date = formatDate(props.arrivalDate, i18n.language);

  return (
    <div className="relative isolate overflow-hidden rounded-lg bg-ink text-ground shadow-md">
      {to.country === null ? null : (
        <img
          src={photoSrc(to.country, 1280)}
          srcSet={`${photoSrc(to.country, 640)} 640w, ${photoSrc(to.country, 1280)} 1280w`}
          sizes="(min-width: 1120px) 1120px, 100vw"
          alt=""
          className="pass-photo-in absolute inset-0 -z-10 size-full object-cover"
        />
      )}
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-ink via-ink/70 to-ink/30" />
      <div className="flex flex-col gap-4 p-5 pt-24 sm:gap-5 sm:p-8 sm:pt-32">
        <p className="text-eyebrow font-semibold uppercase tracking-[0.1em] text-ground/85">
          {name === "" ? greeting : `${greeting}, ${name}`}
        </p>
        <h1 className="pass-code-in text-screen font-extrabold break-words sm:max-w-[28ch]">
          {numeral === null || at < 0 ? (
            sentence
          ) : (
            <>
              {sentence.slice(0, at)}
              <span className="text-hero font-extrabold lg:text-hero-lg">{numeral}</span>
              {sentence.slice(at + numeral.length)}
            </>
          )}
        </h1>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <p className="flex items-center gap-3" aria-hidden="true">
            <PlaceCode code={from.code} flag={from.country} />
            <Plane size={18} className="rotate-45 text-ground/80" />
            <PlaceCode code={to.code} flag={to.country} />
          </p>
          <p className="flex flex-col text-small text-ground/90 sm:items-end">
            <span>{props.arrivalTime === null ? date : `${date} · ${props.arrivalTime}`}</span>
            <span>{t("hero.route", { origin: props.origin, destination: city })}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

function PlaceCode(props: {
  code: string;
  flag: Parameters<typeof Flag>[0]["code"] | null;
}): JSX.Element {
  return (
    <span className="flex items-center gap-2">
      {props.flag === null ? null : <Flag code={props.flag} />}
      <span className={cn("text-title font-extrabold tracking-wide")}>{props.code}</span>
    </span>
  );
}
