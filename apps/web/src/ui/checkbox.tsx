import { Check } from "lucide-react";
import { type JSX, useId } from "react";
import { cn } from "../lib/cn.js";

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  hideLabel?: boolean;
  disabled?: boolean;
  id?: string;
}

/** A native checkbox drawn as a 22 px square inside a 44 px hit area (07 §6). */
export function Checkbox({
  checked,
  onChange,
  label,
  hideLabel = false,
  disabled = false,
  id,
}: CheckboxProps): JSX.Element {
  const generated = useId();
  const inputId = id ?? generated;
  return (
    <label
      htmlFor={inputId}
      className={cn(
        "inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center gap-3",
        disabled && "cursor-not-allowed opacity-45",
      )}
    >
      <input
        id={inputId}
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(event) => {
          onChange(event.target.checked);
        }}
      />
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex size-[22px] shrink-0 items-center justify-center rounded-sm border-2 transition-colors duration-(--duration-fast) peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent",
          checked ? "check-pop border-ink bg-ink text-ground" : "border-control bg-ground",
        )}
      >
        {checked ? <Check size={16} strokeWidth={3} /> : null}
      </span>
      <span className={hideLabel ? "sr-only" : "text-body"}>{label}</span>
    </label>
  );
}
