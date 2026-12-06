import { TriangleAlert } from "lucide-react";
import { type JSX, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDeleteAccount } from "../../lib/mutations/use-delete-account.js";
import { privacyProblem } from "../../lib/mutations/use-export-data.js";
import { Button } from "../../ui/button.js";
import { Dialog } from "../../ui/dialog.js";
import { Field } from "../../ui/field.js";
import { Input } from "../../ui/input.js";

export interface DeleteAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The person must sign in again before this can go ahead. */
  onNeedsFreshSession: () => void;
  /** Called from the finished state: the account is gone, start over. */
  onRestart: () => void;
}

/** Deleting is final, so the person types the word first and "Keep my account" has the focus. */
export function DeleteAccountDialog({
  open,
  onOpenChange,
  onNeedsFreshSession,
  onRestart,
}: DeleteAccountDialogProps): JSX.Element {
  const { t } = useTranslation("settings");
  const remove = useDeleteAccount();
  const [typed, setTyped] = useState("");
  const [failed, setFailed] = useState(false);
  const word = t("privacy.dialog.confirmWord");
  const finished = remove.isSuccess;
  const safeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    // After Radix has placed focus on its first control, move it to the safe choice.
    const id = setTimeout(() => safeButton.current?.focus(), 0);
    return () => clearTimeout(id);
  }, [open, finished]);

  const close = (next: boolean) => {
    if (remove.isPending) return;
    if (!next) {
      setTyped("");
      setFailed(false);
    }
    onOpenChange(next);
  };

  const confirm = () => {
    if (typed !== word || remove.isPending) return;
    setFailed(false);
    remove.mutate(undefined, {
      onError: (error) => {
        if (privacyProblem(error) === "again") {
          close(false);
          onNeedsFreshSession();
        } else {
          setFailed(true);
        }
      },
    });
  };

  if (finished) {
    return (
      <Dialog
        open={open}
        onOpenChange={() => undefined}
        dismissible={false}
        title={t("privacy.dialog.doneTitle")}
        description={t("privacy.dialog.doneBody")}
        actions={
          <Button ref={safeButton} onClick={onRestart}>
            {t("privacy.dialog.restart")}
          </Button>
        }
      >
        <p className="text-body">{t("privacy.dialog.doneBody")}</p>
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={close}
      title={t("privacy.dialog.title")}
      description={t("privacy.dialog.body")}
      actions={
        <>
          <Button
            variant="secondary"
            disabled={typed !== word}
            loading={remove.isPending}
            loadingLabel={t("privacy.dialog.deleting")}
            iconStart={<TriangleAlert aria-hidden="true" size={18} className="text-on-urgent" />}
            onClick={confirm}
          >
            {t("privacy.dialog.confirm")}
          </Button>
          <Button ref={safeButton} disabled={remove.isPending} onClick={() => close(false)}>
            {t("privacy.dialog.keep")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-small text-ink-secondary">{t("privacy.dialog.what")}</p>
        <Field label={t("privacy.dialog.label")} htmlFor="delete-confirm">
          <Input
            id="delete-confirm"
            value={typed}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              // Enter must never delete: the button is the only way.
              if (e.key === "Enter") e.preventDefault();
            }}
          />
        </Field>
        {failed ? (
          <p role="alert" className="text-small font-semibold text-on-urgent">
            {t("privacy.dialog.failed")}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
