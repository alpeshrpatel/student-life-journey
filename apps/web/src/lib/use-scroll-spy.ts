import { useEffect, useState } from "react";
import { canObserve } from "./use-in-view.js";

/**
 * Scroll spy: which of these sections (by element id, in page order) is being read.
 * A section counts as "being read" while it crosses a band near the top third of the screen.
 */
export function useScrollSpy(ids: readonly string[]): string | undefined {
  const [active, setActive] = useState<string | undefined>(ids[0]);
  const key = ids.join("|");
  useEffect(() => {
    const list = key === "" ? [] : key.split("|");
    setActive((current) => (current !== undefined && list.includes(current) ? current : list[0]));
    if (!canObserve() || list.length === 0) return;
    const seen = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) seen.add(entry.target.id);
          else seen.delete(entry.target.id);
        }
        const first = list.find((id) => seen.has(id));
        if (first !== undefined) setActive(first);
      },
      { rootMargin: "-20% 0px -65% 0px" },
    );
    for (const id of list) {
      const node = document.getElementById(id);
      if (node !== null) observer.observe(node);
    }
    return () => {
      observer.disconnect();
    };
  }, [key]);
  return active;
}
