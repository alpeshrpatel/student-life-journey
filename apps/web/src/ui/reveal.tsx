import { type JSX, type ReactNode, useRef } from "react";
import { cn } from "../lib/cn.js";
import { canObserve, useInView } from "../lib/use-in-view.js";

/**
 * Plays a short rise-and-fade once, the first time the content enters the screen.
 * Without IntersectionObserver (or with reduced motion, in CSS) the content is simply there.
 */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  /** Milliseconds, to stagger a row of items that enter together. */
  delay?: number;
}): JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  return (
    <div
      ref={ref}
      className={cn(canObserve() && "reveal", className)}
      data-in={inView ? "" : undefined}
      style={delay > 0 ? { transitionDelay: `${String(delay)}ms` } : undefined}
    >
      {children}
    </div>
  );
}
