import { Loader2 } from "lucide-react";
import { type JSX, type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AUTOCOMPLETE_MIN_CHARS, useAutocomplete } from "../../lib/queries/use-autocomplete.js";
import { cn } from "../../lib/cn.js";
import { Input } from "../../ui/input.js";

export const AUTOCOMPLETE_DEBOUNCE_MS = 300;

export interface CityFieldProps {
  id: string;
  value: string;
  onChange: (text: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  invalid?: boolean;
  "aria-describedby"?: string | undefined;
  inputRef?: (node: HTMLInputElement | null) => void;
}

/**
 * A city text box with suggestions (WAI-ARIA combobox, list autocomplete). Free text is always accepted:
 * a failed or empty lookup never blocks the form and never shows an error.
 */
export function CityField(props: CityFieldProps): JSX.Element {
  const { id, value, onChange, onBlur, placeholder, invalid, inputRef } = props;
  const { t } = useTranslation("onboarding");
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [debounced, setDebounced] = useState("");
  // The text that was just chosen from the list: no new lookup for it.
  const chosen = useRef<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), AUTOCOMPLETE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [value]);

  const settled = debounced.trim() === value.trim();
  const query = useAutocomplete(chosen.current === value ? "" : debounced);
  const suggestions = settled ? (query.data?.suggestions ?? []) : [];
  const typedEnough = value.trim().length >= AUTOCOMPLETE_MIN_CHARS;
  const loading = typedEnough && chosen.current !== value && (!settled || query.isFetching);
  const showNone =
    typedEnough &&
    settled &&
    query.isSuccess &&
    suggestions.length === 0 &&
    chosen.current !== value;
  const expanded = open && (suggestions.length > 0 || showNone);

  function choose(label: string): void {
    chosen.current = label;
    onChange(label);
    setOpen(false);
    setActive(-1);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "Escape") {
      if (expanded) {
        event.preventDefault();
        setOpen(false);
        setActive(-1);
      }
      return;
    }
    if (suggestions.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (event.key === "Enter" && expanded && active >= 0) {
      // Choosing a suggestion must not also advance the wizard.
      event.preventDefault();
      const picked = suggestions[active];
      if (picked !== undefined) choose(picked.label);
    }
  }

  return (
    <div className="relative">
      <Input
        id={id}
        ref={inputRef}
        role="combobox"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={expanded && active >= 0 ? `${listId}-${String(active)}` : undefined}
        aria-describedby={props["aria-describedby"]}
        autoComplete="off"
        placeholder={placeholder}
        invalid={invalid ?? false}
        value={value}
        onChange={(event) => {
          chosen.current = null;
          setOpen(true);
          setActive(-1);
          onChange(event.target.value);
        }}
        onBlur={() => {
          setOpen(false);
          onBlur?.();
        }}
        onKeyDown={onKeyDown}
      />
      {loading ? (
        <Loader2
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute end-3 top-1/2 -mt-2 animate-spin text-ink-tertiary motion-reduce:animate-none"
        />
      ) : null}
      <ul
        id={listId}
        role="listbox"
        aria-label={t("cityField.suggestions")}
        hidden={!expanded}
        className="absolute inset-x-0 top-full z-10 mt-1 max-h-60 overflow-auto border border-control bg-surface shadow-md"
      >
        {suggestions.map((s, index) => (
          <li
            key={s.label}
            id={`${listId}-${String(index)}`}
            role="option"
            aria-selected={index === active}
            // mousedown, not click: the input's blur would close the list before a click lands.
            onMouseDown={(event) => {
              event.preventDefault();
              choose(s.label);
            }}
            className={cn(
              "min-h-11 cursor-pointer px-3 py-2.5 text-body text-ink",
              index === active && "bg-selected text-on-selected",
            )}
          >
            {s.label}
          </li>
        ))}
        {showNone ? (
          <li role="presentation" className="px-3 py-2.5 text-small text-ink-secondary">
            {t("cityField.none")}
          </li>
        ) : null}
      </ul>
    </div>
  );
}
