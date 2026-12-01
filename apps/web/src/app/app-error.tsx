import * as Sentry from "@sentry/react";
import { type JSX, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useRouteError } from "react-router";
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
    Sentry.captureException(error);
  }, [error]);
  return <AppError />;
}
