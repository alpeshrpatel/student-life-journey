import type { JSX } from "react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  dismissInstall,
  isInstallDismissed,
  sessionCount,
  useInstall,
} from "../lib/offline/install.js";
import { Button } from "./button.js";
import { useToast } from "./toast.js";

/**
 * "Install the app for offline access." Quiet and non-modal. It waits for the second visit, never
 * returns for 14 days after "Not now", and on iPhone shows the three Home Screen steps instead of a
 * prompt (S-R2-006). The shell only renders for onboarded people, so there is no onboarding check here.
 */
export function InstallBar(): JSX.Element | null {
  const { t } = useTranslation();
  const toast = useToast();
  const { state, justInstalled, prompt } = useInstall();
  const [hidden, setHidden] = useState(() => isInstallDismissed());
  const [showSteps, setShowSteps] = useState(false);

  const announced = useRef(false);
  useEffect(() => {
    if (!justInstalled || announced.current) return;
    announced.current = true;
    toast.show(t("install.installed"));
  }, [justInstalled, toast, t]);

  const eligible =
    (state === "promptable" || state === "ios-manual") && sessionCount() >= 2 && !hidden;
  if (!eligible) return null;

  const close = (): void => {
    dismissInstall();
    setHidden(true);
  };

  return (
    <div
      role="region"
      aria-label={t("install.action")}
      className="flex flex-col gap-2 border-t border-rule bg-surface px-4 py-3"
    >
      {showSteps ? (
        <>
          <p className="text-small font-bold text-ink">{t("install.iosTitle")}</p>
          <ol className="list-decimal ps-5 text-small text-ink">
            <li>{t("install.step1")}</li>
            <li>{t("install.step2")}</li>
            <li>{t("install.step3")}</li>
          </ol>
          <div>
            <Button variant="ghost" onClick={close}>
              {t("install.done")}
            </Button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <p className="min-w-0 flex-1 text-small font-semibold text-ink">{t("install.prompt")}</p>
          <Button
            onClick={() => {
              if (state === "ios-manual") {
                setShowSteps(true);
                return;
              }
              void prompt().then((outcome) => {
                if (outcome === "dismissed") close();
              });
            }}
          >
            {t("install.action")}
          </Button>
          <Button variant="ghost" onClick={close}>
            {t("install.notNow")}
          </Button>
        </div>
      )}
    </div>
  );
}
