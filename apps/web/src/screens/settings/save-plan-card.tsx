import { type JSX, useState } from "react";
import { useTranslation } from "react-i18next";
import { authClient } from "../../lib/auth-client.js";
import { useConfig } from "../../lib/queries/use-config.js";
import { Banner } from "../../ui/banner.js";
import { Button } from "../../ui/button.js";

/**
 * A guest's plan lives in this browser. Signing in with Google moves it to an account that opens
 * anywhere. Shown to guests only, and only where Google sign-in is switched on.
 */
export function SavePlanCard({ isGuest }: { isGuest: boolean }): JSX.Element | null {
  const { t } = useTranslation("settings");
  const { signIn } = useConfig();
  const [working, setWorking] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!isGuest || !signIn.google) return null;

  const save = () => {
    setWorking(true);
    setFailed(false);
    authClient.signIn
      .social({ provider: "google", callbackURL: "/settings?saved=1" })
      .then((result) => {
        if (result.error) {
          setWorking(false);
          setFailed(true);
        }
      })
      .catch(() => {
        setWorking(false);
        setFailed(true);
      });
  };

  return (
    <section aria-labelledby="settings-save" className="flex flex-col gap-3">
      <Banner
        tone="info"
        role="note"
        title={t("save.title")}
        action={
          <Button loading={working} loadingLabel={t("save.working")} onClick={save}>
            {t("save.action")}
          </Button>
        }
      >
        {t("save.body")}
      </Banner>
      {failed ? (
        <p role="alert" className="text-small font-semibold text-on-urgent">
          {t("save.failed")}
        </p>
      ) : null}
    </section>
  );
}
