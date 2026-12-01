import "@fontsource-variable/archivo";
import * as Sentry from "@sentry/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { AppError } from "./app/app-error.js";
import { Providers } from "./app/providers.js";
import { router } from "./app/router.js";
import "./i18n/index.js";
import { initSentry } from "./lib/sentry.js";
import "./styles/app.css";

initSentry();

const container = document.getElementById("root");
if (container === null) {
  throw new Error("Missing #root element");
}

createRoot(container).render(
  <StrictMode>
    <Sentry.ErrorBoundary fallback={<AppError />}>
      <Providers>
        <RouterProvider router={router} />
      </Providers>
    </Sentry.ErrorBoundary>
  </StrictMode>,
);
