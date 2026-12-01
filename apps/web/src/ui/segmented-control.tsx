import { type JSX, type KeyboardEvent, useId, useRef } from "react";
import { cn } from "../lib/cn.js";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  meta?: string;
}

export interface SegmentedControlProps<T extends string> {
  label: string;
  hideLabel?: boolean;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  variant?: "radio" | "tabs";
  idBase?: string;
}

/**
 * Two to four mutually exclusive options in one row (07_UX_DESIGN_SYSTEM §6).
 * `radio` is a radiogroup with a roving tab stop; `tabs` follows the WAI-ARIA tabs
 * pattern with automatic activation.
 */
export function SegmentedControl<T extends string>({
  label,
  hideLabel = false,
  options,
  value,
  onChange,
  variant = "radio",
  idBase,
}: SegmentedControlProps<T>): JSX.Element {
  if (import.meta.env.DEV && (options.length < 2 || options.length > 4)) {
    throw new Error(`SegmentedControl takes 2 to 4 options, got ${String(options.length)}`);
  }
  const generatedId = useId();
  const base = idBase ?? generatedId;
  const labelId = `${base}-label`;
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const tabs = variant === "tabs";
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

  function moveTo(index: number): void {
    const count = options.length;
    const next = ((index % count) + count) % count;
    const option = options[next];
    if (option === undefined) return;
    refs.current[next]?.focus();
    if (option.value !== value) onChange(option.value);
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number): void {
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        event.preventDefault();
        moveTo(index + 1);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        event.preventDefault();
        moveTo(index - 1);
        break;
      case "Home":
        event.preventDefault();
        moveTo(0);
        break;
      case "End":
        event.preventDefault();
        moveTo(options.length - 1);
        break;
      default:
        break;
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span id={labelId} className={cn("text-small font-bold text-ink", hideLabel && "sr-only")}>
        {label}
      </span>
      <div
        role={tabs ? "tablist" : "radiogroup"}
        aria-labelledby={labelId}
        className="grid w-full auto-cols-fr grid-flow-col items-stretch border border-control"
      >
        {options.map((option, index) => {
          const selected = index === selectedIndex;
          return (
            <button
              key={option.value}
              ref={(node) => {
                refs.current[index] = node;
              }}
              type="button"
              id={`${base}-${tabs ? "tab" : "option"}-${option.value}`}
              role={tabs ? "tab" : "radio"}
              {...(tabs
                ? { "aria-selected": selected, "aria-controls": `${base}-panel-${option.value}` }
                : { "aria-checked": selected })}
              tabIndex={selected ? 0 : -1}
              onClick={() => {
                if (!selected) onChange(option.value);
              }}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={cn(
                "relative flex min-h-11 flex-col items-center justify-center px-2 py-1.5 text-center text-control font-bold transition-colors duration-(--duration-fast)",
                index > 0 && "border-l border-control",
                selected
                  ? "bg-selected text-on-selected after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-accent"
                  : "text-ink hover:bg-surface",
              )}
            >
              <span>{option.label}</span>
              {option.meta === undefined ? null : (
                <span className="text-meta font-normal text-ink-secondary">{option.meta}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
