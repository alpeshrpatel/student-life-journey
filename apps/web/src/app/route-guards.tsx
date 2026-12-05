import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, Outlet } from "react-router";
import { Button } from "../ui/button.js";
import { useSession } from "./session.js";

/** Full-page skeleton while the session loads. */
function SessionSkeleton(): JSX.Element {
  const { t } = useTranslation();
  return (
    <main className="min-h-screen bg-ground p-6" aria-busy="true">
      <span className="sr-only" role="status">
        {t("session.loading")}
      </span>
      <div className="h-8 w-48 animate-pulse bg-surface" aria-hidden="true" />
    </main>
  );
}

/** The server could not be reached, or it would not start a guest session. */
function SessionUnavailable(): JSX.Element {
  const { t } = useTranslation();
  return (
    <main className="flex min-h-screen flex-col items-start gap-4 bg-ground p-6 text-ink">
      <h1 className="text-screen font-extrabold">{t("session.unavailable")}</h1>
      <p className="text-body text-ink-secondary">{t("session.unavailableLead")}</p>
      <Button type="button" onClick={() => window.location.reload()}>
        {t("state.retry")}
      </Button>
    </main>
  );
}

/** Every visitor gets a session (a guest one if needed), so this only waits for it. */
export function RequireSession(): JSX.Element {
  const session = useSession();
  if (session.status === "loading") return <SessionSkeleton />;
  if (session.status === "unavailable") return <SessionUnavailable />;
  return <Outlet />;
}

export function RequireOnboarded(): JSX.Element {
  const session = useSession();
  if (session.status === "loading") return <SessionSkeleton />;
  if (session.status === "signedIn" && !session.onboarded) {
    return <Navigate to="/onboarding" replace />;
  }
  return <Outlet />;
}

/**
 * The app's `/` (and the old `/signin`, which the site still links to): onboarded visitors go to
 * the dashboard, everyone else to onboarding. Nobody is sent away to sign in.
 */
export function RootRedirect(): JSX.Element {
  const session = useSession();
  if (session.status === "loading") return <SessionSkeleton />;
  if (session.status === "unavailable") return <SessionUnavailable />;
  return <Navigate to={session.onboarded ? "/dashboard" : "/onboarding"} replace />;
}
