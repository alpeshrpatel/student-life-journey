import { Component, type JSX, type ReactNode, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useRouteError } from "react-router";
import { reportError } from "../lib/report-error.js";
import { Button } from "../ui/button.js";

/** The whole-app failure state: what happened and one way out. */
export function AppError(): JSX.Element {
  const { t } = useTranslation();
  return (
    <main className="flex min-h-screen flex-col items-start gap-4 bg-ground p-6 text-ink">
      <div role="alert">
        <h1 className="text-title font-extrabold">{t("appError.title")}</h1>
      </div>
      <Button onClick={() => window.location.reload()}>{t("appError.reload")}</Button>
    </main>
  );
}

/** The router catches render errors itself, so they are reported from here. */
export function RouteError(): JSX.Element {
  const error = useRouteError();
  useEffect(() => {
    reportError(error);
  }, [error]);
  return <AppError />;
}

/** Catches errors above the router (providers, shell); a class because React has no hook for it. */
export class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: unknown): void {
    reportError(error);
  }

  override render(): ReactNode {
    return this.state.failed ? <AppError /> : this.props.children;
  }
}
