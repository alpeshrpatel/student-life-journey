import type { JSX } from "react";
import { Button } from "./button.js";

export interface StateBlockProps {
  kind: "empty" | "error" | "offline";
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Shows the action as busy (for example while a retry is in flight). */
  busy?: boolean;
}

/** Empty, error and offline states: text between two rules, no illustration (07 §10). */
export function StateBlock({
  kind,
  title,
  message,
  actionLabel,
  onAction,
  busy = false,
}: StateBlockProps): JSX.Element {
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      data-state={kind}
      className="flex flex-col items-start gap-2 border-y border-rule py-5 text-ink"
    >
      <p className="text-body font-bold break-words">{title}</p>
      {message === undefined ? null : <p className="text-small text-ink-secondary">{message}</p>}
      {actionLabel === undefined ? null : (
        <Button variant="secondary" className="mt-1" loading={busy} onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
