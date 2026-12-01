import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import { firstName, formatDate, greetingKey } from "../../lib/format.js";

export interface CountdownHeroProps {
  greetingName: string | null;
  daysUntilArrival: number;
  destination: string;
  origin: string;
  arrivalDate: string;
  arrivalTime: string | null;
}

/** Greeting, the countdown as one `<h1>` sentence, then the arrival date and route. */
export function CountdownHero(props: CountdownHeroProps): JSX.Element {
  const { t, i18n } = useTranslation("dashboard");
  const { t: tCommon } = useTranslation();
  const { daysUntilArrival, destination: city } = props;

  const greeting = tCommon(greetingKey(new Date().getHours()));
  const name = firstName(props.greetingName);

  let count: number | null = null;
  let sentence: string;
  if (daysUntilArrival > 0) {
    count = daysUntilArrival;
    sentence = t("hero.before", { count, city });
  } else if (daysUntilArrival === 0) {
    sentence = t("hero.today", { city });
  } else {
    count = -daysUntilArrival;
    sentence = t("hero.after", { count, city });
  }

  // The numeral is styled inside the sentence, so the heading still reads as one line of text.
  const numeral = count === null ? null : String(count);
  const at = numeral === null ? -1 : sentence.indexOf(numeral);
  const date = formatDate(props.arrivalDate, i18n.language);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-eyebrow font-semibold uppercase text-ink-secondary">
        {name === "" ? greeting : `${greeting}, ${name}`}
      </p>
      <h1 className="text-screen font-extrabold break-words">
        {numeral === null || at < 0 ? (
          sentence
        ) : (
          <>
            {sentence.slice(0, at)}
            <span className="text-hero font-extrabold text-accent lg:text-hero-lg">{numeral}</span>
            {sentence.slice(at + numeral.length)}
          </>
        )}
      </h1>
      <p className="flex flex-wrap gap-x-4 text-small text-ink-secondary">
        <span>{props.arrivalTime === null ? date : `${date} · ${props.arrivalTime}`}</span>
        <span>{t("hero.route", { origin: props.origin, destination: city })}</span>
      </p>
    </div>
  );
}
