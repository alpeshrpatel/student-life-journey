import { type JSX, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, Outlet } from "react-router";
import { goToLandingPage } from "../lib/site-url.js";
import { useSession } from "./session.js";

/** Full-page skeleton while the session loads: neither sign-in nor the screen. */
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

export function RequireAuth(): JSX.Element {
  const session = useSession();
  if (session.status === "loading") return <SessionSkeleton />;
  if (session.status === "signedOut") return <Navigate to="/signin" replace />;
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

export function RedirectIfSignedIn(): JSX.Element {
  const session = useSession();
  if (session.status === "loading") return <SessionSkeleton />;
  if (session.status === "signedIn") {
    return <Navigate to={session.onboarded ? "/dashboard" : "/onboarding"} replace />;
  }
  return <Outlet />;
}

/**
 * The app's `/`: signed-in visitors continue to the dashboard (or onboarding), signed-out
 * visitors go to the landing page. `/signin` stays reachable and is where the landing page's
 * "open the app" links point, so there is no loop.
 */
export function RootRedirect(): JSX.Element {
  const session = useSession();
  const signedOut = session.status === "signedOut";
  useEffect(() => {
    if (signedOut) goToLandingPage();
  }, [signedOut]);
  if (session.status === "signedIn") {
    return <Navigate to={session.onboarded ? "/dashboard" : "/onboarding"} replace />;
  }
  return <SessionSkeleton />;
}
