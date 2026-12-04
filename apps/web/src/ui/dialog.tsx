import * as RadixDialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { type JSX, type ReactNode, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "./button.js";

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  /** Footer buttons, primary last in DOM order. */
  actions?: ReactNode;
  /** Default true: Escape, a click on the overlay and the close button all close it. */
  dismissible?: boolean;
}

/**
 * A modal that traps focus, closes with Escape and returns focus to what opened it (Radix does the
 * work). Below 480 px it is a full-screen sheet. Buttons that open it inside a form must be
 * `type="button"`, or they submit the form. Nested dialogs are not supported.
 */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  actions,
  dismissible = true,
}: DialogProps): JSX.Element {
  const { t } = useTranslation();
  // Radix returns focus only to a `Dialog.Trigger`; this component is controlled, so remember the opener.
  const opener = useRef<HTMLElement | null>(null);
  if (open && opener.current === null && document.activeElement instanceof HTMLElement) {
    opener.current = document.activeElement;
  }
  const blockDismiss = (event: Event) => {
    if (!dismissible) event.preventDefault();
  };
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="dialog-overlay fixed inset-0 z-40 bg-ink/40" />
        <RadixDialog.Content
          className="dialog-content fixed inset-0 z-50 flex flex-col overflow-hidden bg-surface text-ink min-[480px]:inset-auto min-[480px]:left-1/2 min-[480px]:top-1/2 min-[480px]:max-h-[85dvh] min-[480px]:w-[calc(100%-2rem)] min-[480px]:max-w-110 min-[480px]:-translate-x-1/2 min-[480px]:-translate-y-1/2 min-[480px]:rounded-sm min-[480px]:border-t-2 min-[480px]:border-ink min-[480px]:shadow-lg"
          {...(description === undefined ? { "aria-describedby": undefined } : {})}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            opener.current?.focus();
            opener.current = null;
          }}
          onEscapeKeyDown={blockDismiss}
          onPointerDownOutside={blockDismiss}
          onInteractOutside={blockDismiss}
        >
          <header className="flex items-start justify-between gap-3 border-b border-rule p-4">
            <RadixDialog.Title className="text-title font-extrabold">{title}</RadixDialog.Title>
            {dismissible && (
              <RadixDialog.Close asChild>
                <Button type="button" variant="icon" aria-label={t("dialog.close")}>
                  <X size={18} aria-hidden="true" />
                </Button>
              </RadixDialog.Close>
            )}
          </header>
          {description !== undefined && (
            <RadixDialog.Description className="px-4 pt-3 text-small text-ink-secondary">
              {description}
            </RadixDialog.Description>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
          {actions !== undefined && (
            <footer className="flex flex-wrap justify-end gap-3 border-t border-rule p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              {actions}
            </footer>
          )}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
