import "@fontsource-variable/crimson-pro";
import "@fontsource-variable/crimson-pro/wght-italic.css";
import "@fontsource-variable/grenze-gotisch";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { AppErrorBoundary } from "./app/app-error.js";
import { Providers } from "./app/providers.js";
import { router } from "./app/router.js";
import "./i18n/index.js";
import "./styles/app.css";

// Error tracking loads after first paint so it stays out of the first-load bundle.
void import("./lib/sentry.js").then(({ initSentry }) => initSentry());

const container = document.getElementById("root");
if (container === null) {
  throw new Error("Missing #root element");
}

createRoot(container).render(
  <StrictMode>
    <AppErrorBoundary>
      <Providers>
        <RouterProvider router={router} />
      </Providers>
    </AppErrorBoundary>
  </StrictMode>,
);
