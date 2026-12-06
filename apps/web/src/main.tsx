import "@fontsource-variable/archivo";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { AppErrorBoundary } from "./app/app-error.js";
import { Providers } from "./app/providers.js";
import { router } from "./app/router.js";
import { countSession, listenForInstallEvents } from "./lib/offline/install.js";
import { syncOnlineManager } from "./lib/offline/use-online.js";
import "./i18n/index.js";
import "./styles/app.css";

// Error tracking loads after first paint so it stays out of the first-load bundle.
void import("./lib/sentry.js").then(({ initSentry }) => initSentry());

// The install prompt can fire before React mounts, so listen now; count this start for the install bar.
listenForInstallEvents();
countSession();
syncOnlineManager();

// Offline support (S-R2-002): after load so first paint stays fast; production web builds only.
if (
  import.meta.env.PROD &&
  import.meta.env.VITE_TARGET !== "native" &&
  "serviceWorker" in navigator
) {
  window.addEventListener("load", () => {
    void Promise.all([
      import("virtual:pwa-register"),
      import("./lib/offline/service-worker.js"),
    ]).then(([{ registerSW }, { startServiceWorker }]) => startServiceWorker(registerSW));
  });
}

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
