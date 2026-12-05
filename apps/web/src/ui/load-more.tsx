import { type JSX, useRef } from "react";
import { useEffect } from "react";
import { canObserve } from "../lib/use-in-view.js";
import { Button } from "./button.js";

/**
 * Infinite scroll without the trap: when the end of the list scrolls into view it asks for more,
 * and a "Show more" button does the same for keyboards, screen readers and browsers without
 * IntersectionObserver.
 */
export function LoadMore({ label, onMore }: { label: string; onMore: () => void }): JSX.Element {
  const end = useRef<HTMLDivElement>(null);
  const latest = useRef(onMore);
  latest.current = onMore;
  useEffect(() => {
    const node = end.current;
    if (node === null || !canObserve()) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) latest.current();
      },
      { rootMargin: "0px 0px 240px 0px" },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
    };
  }, []);
  return (
    <div ref={end} className="flex justify-center py-3">
      <Button variant="secondary" onClick={onMore}>
        {label}
      </Button>
    </div>
  );
}
