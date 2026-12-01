import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, Outlet } from "react-router";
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
