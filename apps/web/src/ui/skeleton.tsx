import type { JSX } from "react";
import { cn } from "../lib/cn.js";

const WIDTHS = ["w-full", "w-[92%]", "w-[78%]"] as const;

/** Static placeholder bars; hidden from assistive tech (QueryBoundary announces "Loading…"). */
export function Skeleton({
  lines = 1,
  block = false,
  className,
}: {
  lines?: number;
  block?: boolean;
  className?: string;
}): JSX.Element {
  return (
    <div
      aria-hidden="true"
      className={cn("flex flex-col gap-2 motion-safe:animate-pulse", className)}
    >
      {block ? (
        <div data-skeleton="block" className="h-24 w-full bg-track" />
      ) : (
        Array.from({ length: lines }, (_, index) => (
          <div
            key={index}
            data-skeleton="line"
            className={cn("h-3.5 bg-track", WIDTHS[index % WIDTHS.length])}
          />
        ))
      )}
    </div>
  );
}
