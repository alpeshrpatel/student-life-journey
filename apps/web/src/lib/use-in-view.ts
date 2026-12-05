import { type RefObject, useEffect, useState } from "react";

/** True where the browser can report "this just came into view" (not in jsdom or very old browsers). */
export const canObserve = (): boolean => typeof IntersectionObserver !== "undefined";

/**
 * Tells you when an element has entered the screen, using IntersectionObserver.
 * With `once` (the default) it stays true after the first time, which suits reveal-on-scroll.
 * Where the browser cannot observe, it is true straight away so nothing stays hidden.
 */
export function useInView(
  ref: RefObject<Element | null>,
  { once = true, rootMargin = "0px 0px -8% 0px" }: { once?: boolean; rootMargin?: string } = {},
): boolean {
  const [inView, setInView] = useState(!canObserve());
  useEffect(() => {
    const node = ref.current;
    if (node === null || !canObserve()) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            if (once) observer.disconnect();
          } else if (!once) {
            setInView(false);
          }
        }
      },
      { rootMargin, threshold: 0.01 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
    };
  }, [ref, once, rootMargin]);
  return inView;
}
