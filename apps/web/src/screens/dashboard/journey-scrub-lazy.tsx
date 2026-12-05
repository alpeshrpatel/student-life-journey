import { type JSX, lazy, Suspense, useRef } from "react";
import { useInView } from "../../lib/use-in-view.js";

const JourneyScrub = lazy(() => import("./journey-scrub.js"));

/**
 * Lazy loading: the canvas code and the canvas itself load only when this spot is within a screen
 * of the viewport. The space is reserved first, so nothing jumps when it arrives.
 */
export function JourneyScrubLazy({
  origin,
  destination,
}: {
  origin: string;
  destination: string;
}): JSX.Element {
  const spot = useRef<HTMLDivElement>(null);
  const near = useInView(spot, { rootMargin: "0px 0px 100% 0px" });
  return (
    <div ref={spot} className="h-40">
      {near ? (
        <Suspense fallback={<div className="h-40 rounded-lg bg-surface" aria-hidden="true" />}>
          <JourneyScrub origin={origin} destination={destination} />
        </Suspense>
      ) : null}
    </div>
  );
}
