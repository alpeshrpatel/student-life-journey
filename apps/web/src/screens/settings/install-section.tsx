import { type JSX, useState } from "react";
import { useTranslation } from "react-i18next";
import { useInstall } from "../../lib/offline/install.js";
import { Button } from "../../ui/button.js";

/** Settings: install the app. Hidden once installed or when the browser cannot install it. */
export function InstallSection(): JSX.Element | null {
  const { t } = useTranslation();
  const { state, prompt } = useInstall();
  const [showSteps, setShowSteps] = useState(false);
  if (state !== "promptable" && state !== "ios-manual") return null;
  return (
    <section
      aria-labelledby="settings-install"
      className="flex flex-col gap-3 border-t border-rule pt-5"
    >
      <h2 id="settings-install" className="text-title font-extrabold">
        {t("install.settingsLabel")}
      </h2>
      <p className="text-small text-ink-secondary">{t("install.settingsHint")}</p>
      {showSteps ? (
        <ol className="list-decimal ps-5 text-small text-ink">
          <li>{t("install.step1")}</li>
          <li>{t("install.step2")}</li>
          <li>{t("install.step3")}</li>
        </ol>
      ) : (
        <div>
          <Button
            variant="secondary"
            onClick={() => {
              if (state === "ios-manual") setShowSteps(true);
              else void prompt();
            }}
          >
            {t("install.action")}
          </Button>
        </div>
      )}
    </section>
  );
}
