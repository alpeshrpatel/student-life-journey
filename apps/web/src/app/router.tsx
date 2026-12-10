import type { ComponentType } from "react";
import { createBrowserRouter, type RouteObject } from "react-router";
import { RouteError } from "./app-error.js";
import { AppShell } from "./app-shell.js";
import { PlaceholderScreen } from "./placeholder-screen.js";
import { RequireOnboarded, RequireSession, RootRedirect } from "./route-guards.js";

/** Route-level code splitting: each screen is its own chunk, fetched on first visit. */
function lazyScreen<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
  return async () => ({ Component: (await load())[name] });
}

export const routes: RouteObject[] = [
  {
    // One error screen for every route.
    errorElement: <RouteError />,
    children: [
      // Public documents: readable signed out and signed in.
      {
        path: "/legal/privacy",
        lazy: lazyScreen(() => import("../screens/legal/privacy-screen.js"), "PrivacyScreen"),
      },
      {
        path: "/legal/terms",
        lazy: lazyScreen(() => import("../screens/legal/terms-screen.js"), "TermsScreen"),
      },
      // Open access: the site's "Open the app" links still point here, so keep the path.
      { path: "/signin", element: <RootRedirect /> },
      {
        element: <RequireSession />,
        children: [
          {
            path: "/onboarding",
            lazy: lazyScreen(
              () => import("../screens/onboarding/onboarding-screen.js"),
              "OnboardingScreen",
            ),
          },
          {
            element: <RequireOnboarded />,
            children: [
              {
                path: "/welcome",
                lazy: lazyScreen(
                  () => import("../screens/welcome/welcome-screen.js"),
                  "WelcomeScreen",
                ),
              },
              {
                element: <AppShell />,
                children: [
                  {
                    path: "/dashboard",
                    lazy: lazyScreen(
                      () => import("../screens/dashboard/dashboard-screen.js"),
                      "DashboardScreen",
                    ),
                  },
                  {
                    path: "/plan",
                    lazy: lazyScreen(() => import("../screens/plan/plan-screen.js"), "PlanScreen"),
                  },
                  {
                    path: "/tasks",
                    lazy: lazyScreen(
                      () => import("../screens/tasks/tasks-screen.js"),
                      "TasksScreen",
                    ),
                  },
                  {
                    path: "/housing",
                    lazy: lazyScreen(
                      () => import("../screens/housing/housing-screen.js"),
                      "HousingScreen",
                    ),
                  },
                  {
                    path: "/places",
                    lazy: lazyScreen(
                      () => import("../screens/places/places-screen.js"),
                      "PlacesScreen",
                    ),
                  },
                  {
                    path: "/visa",
                    lazy: lazyScreen(() => import("../screens/visa/visa-screen.js"), "VisaScreen"),
                  },
                  {
                    path: "/documents",
                    lazy: lazyScreen(
                      () => import("../screens/documents/documents-screen.js"),
                      "DocumentsScreen",
                    ),
                  },
                  {
                    path: "/rules",
                    lazy: lazyScreen(
                      () => import("../screens/rules/rules-screen.js"),
                      "RulesScreen",
                    ),
                  },
                  {
                    path: "/concierge",
                    element: <PlaceholderScreen titleKey="concierge" inShell />,
                  },
                  {
                    path: "/settings",
                    lazy: lazyScreen(
                      () => import("../screens/settings/settings-screen.js"),
                      "SettingsScreen",
                    ),
                  },
                ],
              },
            ],
          },
        ],
      },
      { path: "/", element: <RootRedirect /> },
      { path: "*", element: <PlaceholderScreen titleKey="notFound" /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
