import { useQuery } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
import { type JSX, useState, useSyncExternalStore } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import { api } from "../../lib/api.js";
import { authClient } from "../../lib/auth-client.js";
import { Button } from "../../ui/button.js";

const subscribeOnline = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};

const BANNER = "rounded-md bg-urgent-tint p-3 text-small text-on-urgent";

export function SignInScreen(): JSX.Element {
  const { t } = useTranslation("auth");
  const { t: tCommon } = useTranslation();
  const [searchParams] = useSearchParams();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(() => searchParams.has("error"));
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine);
  const config = useQuery({ queryKey: ["config"], queryFn: () => api.config() });
  const signupsClosed = config.data?.flags.signupsOpen === false;

  const signIn = async () => {
    setPending(true);
    setFailed(false);
    try {
      // On success the library sends the browser to Google, so the button stays pending.
      // Without `errorCallbackURL` a failed callback would end on the API's own error page.
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/",
        errorCallbackURL: "/signin",
      });
      if (result.error) {
        setFailed(true);
        setPending(false);
      }
    } catch {
      setFailed(true);
      setPending(false);
    }
  };

  return (
    <main className="min-h-screen bg-ground p-6 text-ink">
      <div className="mx-auto flex max-w-105 flex-col items-start gap-6 pt-10">
        <div className="flex items-center gap-2 font-extrabold">
          <span
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-accent text-on-accent"
            aria-hidden="true"
          >
            <MapPin size={18} strokeWidth={2} />
          </span>
          <span>{tCommon("app.name")}</span>
        </div>
        <h1 className="text-screen font-extrabold">{t("signin.title")}</h1>
        <p className="text-lead text-ink-secondary">{t("signin.lead")}</p>
        {!online && (
          <p role="alert" className={`w-full ${BANNER}`}>
            {t("signin.offline")}
          </p>
        )}
        {failed && (
          <p role="alert" className={`w-full ${BANNER}`}>
            {t("signin.error")}
          </p>
        )}
        {/* Google's standard light button: white, thin border, four-colour "G", centred label. */}
        <Button
          variant="secondary"
          size="lg"
          className="w-full rounded-lg border-google-edge bg-google-surface font-semibold text-google-ink shadow-sm enabled:hover:bg-google-hover"
          iconStart={<img src="/google-g.svg" alt="" width={20} height={20} className="block" />}
          loading={pending}
          loadingLabel={t("signin.opening")}
          disabled={!online}
          onClick={() => void signIn()}
        >
          {t("signin.google")}
        </Button>
        {signupsClosed && <p className="text-small text-ink-secondary">{t("signin.closed")}</p>}
        <p className="text-meta text-ink-secondary">
          <Trans
            t={t}
            i18nKey="signin.legal"
            components={{
              terms: <Link to="/legal/terms" className="font-semibold text-accent underline" />,
              privacy: <Link to="/legal/privacy" className="font-semibold text-accent underline" />,
            }}
          />
        </p>
      </div>
    </main>
  );
}
