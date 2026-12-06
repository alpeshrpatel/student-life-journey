import { Plane } from "lucide-react";
import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "../../lib/cn.js";
import { photoSrc } from "./destinations.js";
import { Flag } from "./flag.js";
import {
  destination,
  destinationText,
  origin,
  originText,
  type StartState,
} from "./onboarding-form.js";

export interface PassFact {
  label: string;
  value: string | null;
}

/** Three letters for the pass: the city's airport, the country's main one, or the first letters typed. */
function codeFor(
  country: ReturnType<typeof origin>,
  city: string | null,
  typed: string,
): string | null {
  if (country !== undefined) {
    return country.cities.find((c) => c.name === city)?.iata ?? country.hub;
  }
  const letters = typed
    .replace(/[^\p{L}]/gu, "")
    .slice(0, 3)
    .toUpperCase();
  return letters.length === 3 ? letters : null;
}

/**
 * "Your move": a boarding pass that fills in as the person answers. The one bold element of the
 * flow. Motion only on change (codes rise in, the plane crosses once), none under reduced motion.
 */
export function MovePass(props: {
  state: StartState;
  stepLabel: string;
  facts: readonly PassFact[];
  className?: string;
}): JSX.Element {
  const { t } = useTranslation("onboarding");
  const { state } = props;
  const from = origin(state);
  const to = destination(state);
  const fromCode = codeFor(from, null, state.otherOrigin);
  const toCode = codeFor(to, state.city, state.otherPlace);
  const toName = state.city ?? to?.name ?? (state.otherPlace.trim() || null);
  const fromName = originText(state) || null;
  const ready = fromCode !== null && toCode !== null;

  return (
    <aside
      aria-label={t("pass.label")}
      className={cn(
        "overflow-hidden rounded-lg bg-ground shadow-lg ring-1 ring-rule",
        props.className,
      )}
    >
      {to === undefined ? null : (
        <div className="relative h-28 overflow-hidden sm:h-36">
          <img
            key={to.code}
            src={photoSrc(to.code, 640)}
            alt=""
            className="pass-photo-in absolute inset-0 size-full object-cover"
          />
          <div className="absolute inset-0 bg-linear-to-t from-ink/75 to-ink/0" />
          <p className="absolute bottom-3 start-4 text-title font-extrabold text-ground">
            {destinationText(state).split(",")[0]}
          </p>
        </div>
      )}
      <div className="flex items-center justify-between gap-3 border-b-2 border-dashed border-rule px-4 py-3">
        <p className="text-eyebrow font-semibold uppercase tracking-[0.1em] text-ink-secondary">
          {t("pass.title")}
        </p>
        <p className="rounded-sm bg-selected px-2 py-0.5 text-meta font-semibold text-on-selected">
          {props.stepLabel}
        </p>
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-5">
        <End code={fromCode} name={fromName} flag={from?.code} placeholder={t("pass.chooseFrom")} />
        <div className="relative h-6 w-16 sm:w-24" aria-hidden="true">
          <span className="absolute inset-x-0 top-1/2 border-t-2 border-dotted border-accent/60" />
          <Plane
            key={ready ? `${fromCode}-${toCode}` : "idle"}
            size={20}
            className={cn(
              "pass-plane absolute top-1/2 left-1/2 bg-ground text-accent",
              ready && "pass-plane-fly",
            )}
          />
        </div>
        <End code={toCode} name={toName} flag={to?.code} placeholder={t("pass.chooseTo")} end />
      </div>
      <dl className="grid grid-cols-3 border-t border-rule">
        {props.facts.map((fact, index) => (
          <div
            key={fact.label}
            className={cn(
              "flex min-w-0 flex-col gap-0.5 px-3 py-3",
              index > 0 && "border-s border-rule",
            )}
          >
            <dt className="text-eyebrow font-semibold uppercase tracking-[0.1em] text-ink-secondary">
              {fact.label}
            </dt>
            <dd key={fact.value ?? "none"} className="pass-code-in truncate text-small font-bold">
              {fact.value ?? "—"}
            </dd>
          </div>
        ))}
      </dl>
    </aside>
  );
}

function End(props: {
  code: string | null;
  name: string | null;
  flag: Parameters<typeof Flag>[0]["code"] | undefined;
  placeholder: string;
  end?: boolean;
}): JSX.Element {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", props.end === true && "items-end text-end")}>
      {props.code === null ? (
        <>
          <span aria-hidden="true" className="flex gap-1.5 py-3">
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                className="pass-dot size-1.5 rounded-full bg-accent"
                style={{ animationDelay: `${String(dot * 160)}ms` }}
              />
            ))}
          </span>
          <span className="text-small text-ink-secondary">{props.placeholder}</span>
        </>
      ) : (
        <>
          <span
            key={props.code}
            className="pass-code-in text-figure font-extrabold tracking-wide text-accent sm:text-screen"
          >
            {props.code}
          </span>
          <span
            className={cn(
              "flex min-w-0 items-center gap-1.5 text-small text-ink-secondary",
              props.end === true && "flex-row-reverse",
            )}
          >
            {props.flag === undefined ? null : <Flag code={props.flag} />}
            <span className="truncate">{props.name}</span>
          </span>
        </>
      )}
    </div>
  );
}
