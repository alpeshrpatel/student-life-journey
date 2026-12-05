import { AE, AU, CA, DE, GB, IE, IN, NL, NZ, SG, TR, US } from "country-flag-icons/react/3x2";
import type { JSX } from "react";
import { cn } from "../../lib/cn.js";
import type { CountryCode } from "./destinations.js";

const FLAGS = { AE, AU, CA, DE, GB, IE, IN, NL, NZ, SG, TR, US } satisfies Record<
  CountryCode,
  unknown
>;

/** A country's flag as an inline SVG (emoji flags do not render on Windows). Decorative: the name is always beside it. */
export function Flag({ code, className }: { code: CountryCode; className?: string }): JSX.Element {
  const Svg = FLAGS[code];
  return (
    <Svg
      aria-hidden="true"
      focusable="false"
      className={cn("h-4 w-6 shrink-0 rounded-sm shadow-sm ring-1 ring-rule", className)}
    />
  );
}
