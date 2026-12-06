import { FEEDBACK_MAX, type FeedbackKind } from "@slj/contracts";
import { type JSX, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router";
import { useSendFeedback } from "../../lib/mutations/use-send-feedback.js";
import { Button } from "../../ui/button.js";
import { Dialog } from "../../ui/dialog.js";
import { Field } from "../../ui/field.js";
import { SegmentedControl } from "../../ui/segmented-control.js";
import { useToast } from "../../ui/toast.js";

type Kind = Exclude<FeedbackKind, "source">;
const MIN = 3;

/** "Send feedback": what kind, what happened, then Send. Nothing here asks for contact details. */
export function FeedbackDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}): JSX.Element {
  const { t } = useTranslation("settings");
  const toast = useToast();
  const { pathname } = useLocation();
  const send = useSendFeedback();
  const [kind, setKind] = useState<Kind>("problem");
  const [message, setMessage] = useState("");
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [problem, setProblem] = useState<"failed" | "card" | null>(null);
  const trimmed = message.trim();
  const ready = trimmed.length >= MIN && message.length <= FEEDBACK_MAX;

  const close = (next: boolean) => {
    if (send.isPending) return;
    if (!next) {
      setMessage("");
      setProblem(null);
      setKind("problem");
      setKey(crypto.randomUUID());
    }
    onOpenChange(next);
  };

  const submit = () => {
    if (!ready || send.isPending) return;
    setProblem(null);
    send.mutate(
      { body: { kind, message: trimmed, screen: pathname.slice(0, 60) }, idempotencyKey: key },
      {
        onSuccess: () => {
          close(false);
          toast.show(t("feedback.thanks"));
        },
        onError: (error) => setProblem(error.status === 422 ? "card" : "failed"),
      },
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={close}
      title={t("feedback.title")}
      actions={
        <>
          <Button variant="secondary" disabled={send.isPending} onClick={() => close(false)}>
            {t("feedback.cancel")}
          </Button>
          <Button
            disabled={!ready}
            loading={send.isPending}
            loadingLabel={t("feedback.sending")}
            onClick={submit}
          >
            {t("feedback.send")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <SegmentedControl<Kind>
          label={t("feedback.kind")}
          value={kind}
          onChange={setKind}
          options={[
            { value: "problem", label: t("feedback.kinds.problem") },
            { value: "idea", label: t("feedback.kinds.idea") },
            { value: "praise", label: t("feedback.kinds.praise") },
          ]}
        />
        <Field label={t("feedback.label")} htmlFor="feedback-message" hint={t("feedback.hint")}>
          <textarea
            id="feedback-message"
            rows={5}
            maxLength={FEEDBACK_MAX + 200}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            aria-describedby="feedback-message-hint feedback-count"
            className="min-h-28 w-full rounded-md border border-control bg-surface p-2.5 text-body text-ink placeholder:text-ink-tertiary focus:border-accent"
          />
        </Field>
        <p
          id="feedback-count"
          className={
            message.length > FEEDBACK_MAX
              ? "text-meta font-semibold text-on-urgent"
              : "text-meta text-ink-secondary"
          }
        >
          {t("feedback.count", { count: message.length, max: FEEDBACK_MAX })}
        </p>
        {problem === null ? null : (
          <p role="alert" className="text-small font-semibold text-on-urgent">
            {t(problem === "card" ? "feedback.card" : "feedback.failed")}
          </p>
        )}
      </div>
    </Dialog>
  );
}
