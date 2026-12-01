import type { JSX } from "react";
import { cn } from "../lib/cn.js";

export type Priority = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

const STYLES: Record<Priority, string> = {
  CRITICAL: "bg-urgent border-urgent-edge",
  HIGH: "bg-ink border-ink",
  MEDIUM: "bg-marker-muted border-marker-muted",
  LOW: "bg-transparent border-control",
};

/** Decorative 8 px square; the priority word in the meta line carries the meaning. */
export function PriorityMarker({ priority }: { priority: Priority }): JSX.Element {
  return (
    <span
      aria-hidden="true"
      data-priority={priority}
      className={cn("inline-block size-2 shrink-0 border", STYLES[priority])}
    />
  );
}
