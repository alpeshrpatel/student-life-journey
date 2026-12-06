import type { JSX } from "react";
import { cn } from "../lib/cn.js";

export interface ProgressBarProps {
  /** 0–100; values outside are clamped. */
  value: number;
  label: string;
  size?: "md" | "sm";
  showValue?: boolean;
  className?: string;
}

/** A thin rail with an accent fill. The fill grows with a transform (not width), so it is cheap. */
export function ProgressBar({
  value,
  label,
  size = "md",
  showValue = false,
  className,
}: ProgressBarProps): JSX.Element {
  const clamped = Math.min(100, Math.max(0, Math.round(Number.isFinite(value) ? value : 0)));
  const percentText = `${String(clamped)}%`;
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        aria-label={label}
        className={cn("flex-1 overflow-hidden bg-track", size === "md" ? "h-1.5" : "h-[3px]")}
      >
        <div
          className="h-full origin-left bg-accent transition-transform duration-(--duration-slow) ease-(--ease-standard) motion-reduce:transition-none"
          style={{ transform: `scaleX(${String(clamped / 100)})` }}
        />
      </div>
      {showValue ? (
        <span aria-hidden="true" className="w-9 text-end text-meta tabular-nums text-ink-secondary">
          {percentText}
        </span>
      ) : null}
    </div>
  );
}
