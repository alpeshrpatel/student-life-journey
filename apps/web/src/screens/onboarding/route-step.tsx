import { MapPin } from "lucide-react";
import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "../../lib/cn.js";
import { Field } from "../../ui/field.js";
import { CityField } from "./city-field.js";
import { CountryGrid } from "./country-grid.js";
import { Flag } from "./flag.js";
import { destination, origin, originText, type StartState } from "./onboarding-form.js";

type Patch = (patch: Partial<StartState>) => void;

/** Step 1: both ends of the move. Tiles first, a typed place for anywhere else. */
export function RouteStep({ state, update }: { state: StartState; update: Patch }): JSX.Element {
  const { t } = useTranslation("onboarding");
  const from = origin(state);
  const to = destination(state);
  const editing = state.editing;
  const typing = editing === "from" ? state.otherOrigin : state.otherPlace;

  const pick = (code: NonNullable<StartState["originCode"]>, city?: string) => {
    if (editing === "from") {
      update({ originCode: code, otherOrigin: "", editing: "to" });
    } else {
      update({ destCode: code, city: city ?? null, otherPlace: "" });
    }
  };
  const sameCountry = to !== undefined && from?.code === to.code;

  return (
    <section aria-labelledby="route-title" className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1
          id="route-title"
          className="text-screen font-extrabold tracking-tight sm:text-[2.5rem] sm:leading-tight"
        >
          {t("route.heading")}
        </h1>
        <p className="text-lead text-ink-secondary">{t("route.subheading")}</p>
      </div>
      <div role="group" aria-label={t("route.endsLabel")} className="grid grid-cols-2 gap-3">
        <EndButton
          label={t("route.from")}
          value={originText(state) || t("route.choose")}
          flag={from?.code}
          active={editing === "from"}
          onClick={() => update({ editing: "from" })}
        />
        <EndButton
          label={t("route.to")}
          value={
            to === undefined
              ? state.otherPlace.trim() || t("route.chooseCountry")
              : state.city === null
                ? to.name
                : `${state.city}, ${to.name}`
          }
          flag={to?.code}
          active={editing === "to"}
          onClick={() => update({ editing: "to" })}
        />
      </div>
      <CountryGrid
        editing={editing}
        originCode={state.originCode}
        destCode={state.destCode}
        onPick={pick}
      />
      <details className="group" open={typing !== ""}>
        <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-small font-semibold text-accent">
          <MapPin size={16} aria-hidden="true" />
          {t(editing === "from" ? "route.elsewhereFrom" : "route.elsewhereTo")}
        </summary>
        <div className="pt-2">
          <Field
            label={t(editing === "from" ? "route.typeFrom" : "route.typeTo")}
            htmlFor={`other-${editing}`}
          >
            <CityField
              id={`other-${editing}`}
              value={typing}
              placeholder={t("route.typePlaceholder")}
              onChange={(text) =>
                editing === "from"
                  ? update({ otherOrigin: text, originCode: null })
                  : update({ otherPlace: text, destCode: null, city: null })
              }
            />
          </Field>
        </div>
      </details>
      {sameCountry ? (
        <p role="note" className="rounded-md bg-selected px-4 py-3 text-small text-on-selected">
          <strong>{t("route.domesticTitle", { country: to.name })}</strong>{" "}
          {t("route.domesticBody")}
        </p>
      ) : null}
      {to === undefined ? null : (
        <section
          aria-labelledby="city-title"
          className="page-in flex flex-col gap-3 rounded-lg bg-surface p-4 sm:p-5"
        >
          <h2 id="city-title" className="text-title font-extrabold">
            {t("route.cityHeading", { country: to.name })}
          </h2>
          <p className="text-small text-ink-secondary">{t("route.cityHint")}</p>
          <ul className="flex flex-wrap gap-2">
            {[
              ...to.cities.map((c) => ({ key: c.name, name: c.name, region: c.region })),
              { key: "", name: null, region: "" },
            ].map((c, index) => {
              const pressed = state.city === c.name;
              return (
                <li
                  key={c.key || "undecided"}
                  className="rise-in"
                  style={{ "--i": index } as React.CSSProperties}
                >
                  <button
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => update({ city: c.name })}
                    className={cn(
                      "flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-control font-semibold transition-colors duration-(--duration-fast) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                      pressed
                        ? "border-accent bg-accent text-on-accent"
                        : "border-control bg-ground text-ink hover:border-accent",
                    )}
                  >
                    {c.name ?? t("route.undecided")}
                    {c.region === "" ? null : (
                      <span
                        className={cn(
                          "text-meta font-normal",
                          pressed ? "text-on-accent" : "text-ink-secondary",
                        )}
                      >
                        {c.region}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </section>
  );
}

function EndButton(props: {
  label: string;
  value: string;
  flag: Parameters<typeof Flag>[0]["code"] | undefined;
  active: boolean;
  onClick: () => void;
}): JSX.Element {
  return (
    <button
      type="button"
      aria-pressed={props.active}
      aria-label={`${props.label}: ${props.value}`}
      onClick={props.onClick}
      className={cn(
        "flex min-h-18 min-w-0 flex-col items-start gap-1 rounded-lg border-2 px-4 py-3 text-start transition-colors duration-(--duration-fast) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        props.active ? "border-accent bg-selected" : "border-rule bg-ground hover:border-control",
      )}
    >
      <span className="text-eyebrow font-semibold uppercase tracking-[0.1em] text-ink-secondary">
        {props.label}
      </span>
      <span className="flex min-w-0 max-w-full items-center gap-2 text-body font-bold sm:text-lead">
        {props.flag === undefined ? null : <Flag code={props.flag} />}
        <span className="truncate">{props.value}</span>
      </span>
    </button>
  );
}
