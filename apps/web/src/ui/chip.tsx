import type { JSX, ReactNode } from "react";
import { cn } from "../lib/cn.js";

export interface ChipProps {
  selected: boolean;
  onToggle: () => void;
  mode?: "checkbox" | "radio";
  icon?: ReactNode;
  disabled?: boolean;
  children: ReactNode;
}

/** A toggle in a group of choices: transport preferences, filters, risk signals. */
export function Chip({
  selected,
  onToggle,
  mode = "checkbox",
  icon,
  disabled = false,
  children,
}: ChipProps): JSX.Element {
  return (
    <button
      type="button"
      role={mode}
      aria-checked={selected}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-[2px] border px-3 py-1.5 text-start text-control font-bold transition-colors duration-(--duration-fast) disabled:cursor-not-allowed disabled:opacity-45",
        selected ? "border-accent bg-selected text-on-selected" : "border-control text-ink",
      )}
    >
      {icon === undefined ? null : (
        <span aria-hidden="true" className="inline-flex shrink-0">
          {icon}
        </span>
      )}
      <span>{children}</span>
    </button>
  );
}

export function ChipGroup({
  label,
  role = "group",
  children,
}: {
  label: string;
  role?: "group" | "radiogroup";
  children: ReactNode;
}): JSX.Element {
  return (
    <div role={role} aria-label={label} className="flex flex-wrap gap-2">
      {children}
    </div>
  );
}
