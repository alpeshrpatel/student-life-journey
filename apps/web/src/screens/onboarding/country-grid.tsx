import { Check, Search } from "lucide-react";
import { type JSX, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "../../lib/cn.js";
import { Input } from "../../ui/input.js";
import { type CountryCode, citySummary, photoSrc, searchDestinations } from "./destinations.js";
import { Flag } from "./flag.js";

/** Twelve photo tiles, filtered by a country or city search. Each tile is a toggle button. */
export function CountryGrid(props: {
  editing: "from" | "to";
  originCode: CountryCode | null;
  destCode: CountryCode | null;
  onPick: (code: CountryCode, city?: string) => void;
}): JSX.Element {
  const { t } = useTranslation("onboarding");
  const [query, setQuery] = useState("");
  const searchId = useId();
  const results = searchDestinations(query);
  const selected = props.editing === "from" ? props.originCode : props.destCode;
  const other = props.editing === "from" ? props.destCode : props.originCode;

  return (
    <div className="flex flex-col gap-4">
      <label htmlFor={searchId} className="sr-only">
        {t("route.search")}
      </label>
      <div className="relative">
        <Search
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-tertiary"
        />
        <Input
          id={searchId}
          type="search"
          autoComplete="off"
          className="ps-10"
          placeholder={t("route.search")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      {results.length === 0 ? (
        <p role="status" className="text-small text-ink-secondary">
          {t("route.noMatch")}
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {results.map((d, index) => {
            const pressed = selected === d.code;
            const isOtherEnd = other === d.code;
            const cityHit =
              query.trim() === ""
                ? undefined
                : d.cities.find((c) => c.name.toLowerCase().startsWith(query.trim().toLowerCase()));
            return (
              <li
                key={d.code}
                className="rise-in"
                style={{ "--i": Math.min(index, 8) } as React.CSSProperties}
              >
                <button
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => props.onPick(d.code, cityHit?.name)}
                  className={cn(
                    "group relative isolate flex h-28 w-full overflow-hidden rounded-lg text-start shadow-md outline-offset-3 focus-visible:outline-3 focus-visible:outline-accent sm:h-32",
                    pressed && "ring-3 ring-accent ring-offset-2 ring-offset-ground",
                  )}
                >
                  <img
                    src={photoSrc(d.code, 640)}
                    srcSet={`${photoSrc(d.code, 640)} 640w, ${photoSrc(d.code, 1280)} 1280w`}
                    sizes="(min-width: 1024px) 260px, 45vw"
                    alt=""
                    loading={index < 6 ? "eager" : "lazy"}
                    decoding="async"
                    className="tile-photo absolute inset-0 -z-10 size-full object-cover"
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-0 -z-10 bg-linear-to-t from-ink/85 via-ink/45 to-ink/10 transition-opacity duration-(--duration-base)",
                      isOtherEnd && "opacity-100",
                    )}
                  />
                  <span className="mt-auto flex min-w-0 items-center gap-2.5 p-3">
                    <Flag code={d.code} className="h-5 w-7.5" />
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-body font-extrabold text-ground">
                        {d.name}
                      </span>
                      <span className="truncate text-meta text-ground/85">
                        {cityHit === undefined ? citySummary(d) : cityHit.name}
                      </span>
                    </span>
                  </span>
                  {pressed ? (
                    <span className="pass-code-in absolute end-2 top-2 flex size-7 items-center justify-center rounded-full bg-accent text-on-accent">
                      <Check size={16} aria-hidden="true" />
                    </span>
                  ) : isOtherEnd ? (
                    <span className="absolute end-2 top-2 rounded-sm bg-ground/90 px-2 py-0.5 text-meta font-semibold text-ink">
                      {t(props.editing === "from" ? "route.badgeTo" : "route.badgeFrom")}
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
