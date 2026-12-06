import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import { dismissUpdate, useUpdateState } from "../lib/offline/service-worker.js";
import { Button } from "./button.js";

/** "A new version is ready." Non-modal, above the bottom tabs; Reload switches to the new code. */
export function UpdateBar(): JSX.Element | null {
  const { t } = useTranslation();
  const update = useUpdateState();
  if (!update.ready) return null;
  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-2 border-t border-rule bg-surface px-4 py-2"
    >
      <p className="min-w-0 flex-1 text-small font-semibold text-ink">{t("update.ready")}</p>
      <Button size="md" onClick={() => void update.apply()}>
        {t("update.reload")}
      </Button>
      <Button size="md" variant="ghost" onClick={dismissUpdate}>
        {t("update.dismiss")}
      </Button>
    </div>
  );
}
