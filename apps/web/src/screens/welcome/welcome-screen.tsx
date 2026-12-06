import type { Intake } from "@slj/contracts";
import { CalendarDays, ListChecks, Plane, Sparkles } from "lucide-react";
import type { CSSProperties, JSX, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { firstName, formatDate } from "../../lib/format.js";
import { useDashboard } from "../../lib/queries/use-dashboard.js";
import { useMe } from "../../lib/queries/use-me.js";
import { useRelocation } from "../../lib/queries/use-relocation.js";
import { destinationByCode, photoSrc } from "../onboarding/destinations.js";
import { Flag } from "../onboarding/flag.js";
import { matchPlace } from "../onboarding/onboarding-form.js";

const INTAKE_KEYS = ["purpose", "work", "companions", "takeoff", "fund"] as const;

/** Three letters for a place: its city's airport, its country's main one, or its first letters. */
function codeOf(place: string): { code: string; flag: ReturnType<typeof matchPlace> } {
  const match = matchPlace(place);
  const country = destinationByCode(match?.code);
  if (country !== undefined) {
    const iata = country.cities.find((c) => c.name === match?.city)?.iata ?? country.hub;
    return { code: iata, flag: match };
  }
  return {
    code: place
      .replace(/[^\p{L}]/gu, "")
      .slice(0, 3)
      .toUpperCase(),
    flag: null,
  };
}

/**
 * "Your plan is ready": the moment between the start flow and the dashboard. The destination
 * photo, one plane flying the route, and three numbers that say what comes next.
 */
export function WelcomeScreen(): JSX.Element {
  const { t, i18n } = useTranslation("onboarding");
  const dashboard = useDashboard().data;
  const intake = useRelocation().data?.intake ?? null;
  const me = useMe().data;

  if (dashboard === undefined) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ink p-6" aria-busy="true">
        <p role="status" className="text-title font-extrabold text-ground">
          {t("ready.loading")}
        </p>
      </main>
    );
  }

  const from = codeOf(dashboard.origin);
  const to = codeOf(dashboard.destination);
  const name = firstName(dashboard.greetingName ?? me?.profile.displayName ?? null);
  const first = dashboard.nextAction?.title ?? dashboard.topPriorities[0]?.title ?? null;
  const estimated = intake?.arrivalEstimated === true;
  const days = dashboard.daysUntilArrival;
  const contactEmail = me?.profile.contactEmail ?? null;

  return (
    <main className="min-h-screen bg-surface text-ink">
      <section className="relative isolate overflow-hidden bg-ink text-ground">
        {to.flag === null ? null : (
          <img
            src={photoSrc(to.flag.code, 1280)}
            srcSet={`${photoSrc(to.flag.code, 640)} 640w, ${photoSrc(to.flag.code, 1280)} 1280w`}
            sizes="100vw"
            alt=""
            className="pass-photo-in absolute inset-0 -z-10 size-full object-cover"
          />
        )}
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-ink via-ink/70 to-ink/30" />
        <div className="mx-auto flex max-w-4xl flex-col gap-8 px-4 pt-16 pb-12 sm:px-6 sm:pt-24 sm:pb-16">
          <div className="flex flex-col gap-3">
            <p className="pass-code-in flex items-center gap-2 text-small font-semibold text-ground/85">
              <Sparkles size={16} aria-hidden="true" />
              {t("ready.route", { origin: dashboard.origin, destination: dashboard.destination })}
            </p>
            <h1 className="pass-code-in text-[2.25rem] leading-tight font-extrabold tracking-tight sm:text-[3.5rem]">
              {name === "" ? t("ready.greetingNoName") : t("ready.greeting", { name })}
            </h1>
          </div>
          <div aria-hidden="true" className="flex items-end gap-4">
            <RouteEnd code={from.code} flag={from.flag?.code} />
            <div className="relative h-14 w-44 shrink-0 [--arc-width:152px] sm:w-72 sm:[--arc-width:264px]">
              <span className="arc-trail absolute inset-x-0 bottom-2 border-t-2 border-dashed border-ground/60" />
              <span className="arc-x absolute bottom-0 left-0">
                <span className="arc-y block">
                  <Plane size={24} className="text-ground" />
                </span>
              </span>
            </div>
            <RouteEnd code={to.code} flag={to.flag?.code} />
          </div>
        </div>
      </section>

      <div className="mx-auto -mt-6 flex max-w-4xl flex-col gap-8 px-4 pb-16 sm:px-6">
        <dl className="grid gap-3 sm:grid-cols-3">
          <Stat
            index={0}
            icon={<CalendarDays size={18} aria-hidden="true" />}
            label={t("ready.daysLabel")}
            value={days > 0 ? String(days) : t("ready.landed")}
            note={
              estimated
                ? t("ready.daysEstimated")
                : t("ready.daysExact", { date: formatDate(dashboard.arrivalDate, i18n.language) })
            }
          />
          <Stat
            index={1}
            icon={<ListChecks size={18} aria-hidden="true" />}
            label={t("ready.tasksLabel")}
            value={String(dashboard.openTaskCount)}
            note={t("ready.tasksNote")}
          />
          <Stat
            index={2}
            icon={<Sparkles size={18} aria-hidden="true" />}
            label={t("ready.firstLabel")}
            value={first ?? t("ready.firstNone")}
            small
          />
        </dl>

        {intake === null ? null : (
          <section aria-labelledby="planned-around" className="flex flex-col gap-3">
            <h2 id="planned-around" className="text-title font-extrabold">
              {t("ready.answersLabel")}
            </h2>
            <ul className="flex flex-wrap gap-2">
              {INTAKE_KEYS.map((key, index) => (
                <li
                  key={key}
                  className="rise-in rounded-full bg-ground px-3 py-1.5 text-small font-semibold ring-1 ring-rule"
                  style={{ "--i": index + 3 } as CSSProperties}
                >
                  {answerLabel(t, key, intake)}
                </li>
              ))}
            </ul>
          </section>
        )}

        {contactEmail === null ? null : (
          <p className="text-small text-ink-secondary">
            {t("ready.emailSaved", { email: contactEmail })}
          </p>
        )}

        <div>
          <Link
            to="/dashboard"
            replace
            className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-accent px-6 text-control font-extrabold text-on-accent transition-colors duration-(--duration-fast) hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:bg-accent-pressed"
          >
            {t("ready.open")}
          </Link>
        </div>
      </div>
    </main>
  );
}

function answerLabel(
  t: (key: string) => string,
  key: (typeof INTAKE_KEYS)[number],
  intake: Intake,
): string {
  return t(`questions.${key}.options.${intake[key]}`);
}

function RouteEnd(props: {
  code: string;
  flag: Parameters<typeof Flag>[0]["code"] | undefined;
}): JSX.Element {
  return (
    <span className="flex flex-col items-start gap-1">
      {props.flag === undefined ? null : <Flag code={props.flag} />}
      <span className="text-[2rem] leading-none font-extrabold tracking-wide sm:text-[2.75rem]">
        {props.code}
      </span>
    </span>
  );
}

function Stat(props: {
  index: number;
  icon: ReactNode;
  label: string;
  value: string;
  note?: string;
  small?: boolean;
}): JSX.Element {
  return (
    <div
      className="rise-in flex flex-col gap-2 rounded-lg bg-ground p-5 shadow-md ring-1 ring-rule"
      style={{ "--i": props.index } as CSSProperties}
    >
      <dt className="flex items-center gap-2 text-meta font-semibold text-ink-secondary">
        <span className="text-accent">{props.icon}</span>
        {props.label}
      </dt>
      <dd
        className={
          props.small === true
            ? "text-lead font-bold"
            : "text-[2.5rem] leading-none font-extrabold text-accent"
        }
      >
        {props.value}
      </dd>
      {props.note === undefined ? null : (
        <dd className="text-meta text-ink-secondary">{props.note}</dd>
      )}
    </div>
  );
}
