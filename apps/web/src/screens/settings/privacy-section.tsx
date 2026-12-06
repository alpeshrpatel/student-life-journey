import { type JSX, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { useSignOut } from "../../app/session.js";
import { authClient } from "../../lib/auth-client.js";
import { downloadJson } from "../../lib/download.js";
import { privacyProblem, useExportData } from "../../lib/mutations/use-export-data.js";
import { Banner } from "../../ui/banner.js";
import { Button } from "../../ui/button.js";
import { useToast } from "../../ui/toast.js";
import { DeleteAccountDialog } from "./delete-account-dialog.js";

const subscribeOnline = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};

/** Settings: copy my data, sign out everywhere, delete my account. */
export function PrivacySection({ isGuest }: { isGuest: boolean }): JSX.Element {
  const { t } = useTranslation("settings");
  const toast = useToast();
  const signOut = useSignOut();
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine);
  const exportData = useExportData();
  const [dialog, setDialog] = useState(false);
  const [message, setMessage] = useState<"again" | "limit" | "failed" | "signOut" | null>(null);
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);

  const download = () => {
    setMessage(null);
    exportData.mutate(undefined, {
      onSuccess: (data) => {
        downloadJson(`landed-data-${data.generatedAt.slice(0, 10)}.json`, data);
        toast.show(t("privacy.export.done"));
      },
      onError: (error) => setMessage(privacyProblem(error)),
    });
  };

  const signOutEverywhere = async () => {
    setMessage(null);
    try {
      await authClient.revokeSessions();
      await signOut();
    } catch {
      setMessage("signOut");
    }
  };

  const hint = online ? undefined : t("privacy.needsConnection");
  const problemKey =
    message === "again"
      ? "privacy.again.title"
      : message === "limit"
        ? "privacy.export.limit"
        : message === "signOut"
          ? "privacy.signOutAll.failed"
          : "privacy.export.failed";

  return (
    <section
      aria-labelledby="settings-privacy"
      className="flex flex-col gap-4 border-t border-rule pt-5"
    >
      <h2 id="settings-privacy" className="text-title font-extrabold">
        {t("privacy.title")}
      </h2>
      <p className="text-small text-ink-secondary">{t("privacy.intro")}</p>
      {message === null ? null : (
        <Banner
          tone="urgent"
          role="alert"
          title={t(problemKey)}
          {...(message === "again"
            ? {
                action: (
                  <Button variant="secondary" onClick={() => void signOut()}>
                    {t("privacy.again.action")}
                  </Button>
                ),
              }
            : {})}
        />
      )}
      <ul className="flex flex-col divide-y divide-rule border-y border-rule">
        <li className="flex flex-col gap-2 py-3">
          <p className="text-body font-bold">{t("privacy.export.title")}</p>
          <p className="text-small text-ink-secondary">{hint ?? t("privacy.export.hint")}</p>
          <div>
            <Button
              variant="secondary"
              disabled={!online}
              loading={exportData.isPending}
              loadingLabel={t("privacy.export.working")}
              onClick={download}
            >
              {t("privacy.export.action")}
            </Button>
          </div>
        </li>
        {isGuest ? null : (
          <li className="flex flex-col gap-2 py-3">
            <p className="text-body font-bold">{t("privacy.signOutAll.title")}</p>
            <p className="text-small text-ink-secondary">{hint ?? t("privacy.signOutAll.hint")}</p>
            <div>
              <Button
                variant="secondary"
                disabled={!online}
                onClick={() =>
                  confirmingSignOut ? void signOutEverywhere() : setConfirmingSignOut(true)
                }
              >
                {t(confirmingSignOut ? "privacy.signOutAll.confirm" : "privacy.signOutAll.action")}
              </Button>
            </div>
          </li>
        )}
        <li className="flex flex-col gap-2 py-3">
          <p className="text-body font-bold">{t("privacy.delete.title")}</p>
          <p className="text-small text-ink-secondary">{hint ?? t("privacy.delete.hint")}</p>
          <div>
            <Button variant="secondary" disabled={!online} onClick={() => setDialog(true)}>
              {t("privacy.delete.action")}
            </Button>
          </div>
        </li>
      </ul>
      <DeleteAccountDialog
        open={dialog}
        onOpenChange={setDialog}
        onNeedsFreshSession={() => setMessage("again")}
        onRestart={() => window.location.assign("/")}
      />
    </section>
  );
}
