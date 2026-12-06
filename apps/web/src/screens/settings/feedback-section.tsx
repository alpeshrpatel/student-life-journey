import { type JSX, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../../ui/button.js";
import { FeedbackDialog } from "./feedback-dialog.js";

/** Settings: a way to tell us what went wrong or what would help. */
export function FeedbackSection(): JSX.Element {
  const { t } = useTranslation("settings");
  const [open, setOpen] = useState(false);
  return (
    <section
      aria-labelledby="settings-feedback"
      className="flex flex-col gap-3 border-t border-rule pt-5"
    >
      <h2 id="settings-feedback" className="text-title font-extrabold">
        {t("feedback.section")}
      </h2>
      <p className="text-small text-ink-secondary">{t("feedback.intro")}</p>
      <div>
        <Button variant="secondary" onClick={() => setOpen(true)}>
          {t("feedback.open")}
        </Button>
      </div>
      <FeedbackDialog open={open} onOpenChange={setOpen} />
    </section>
  );
}
