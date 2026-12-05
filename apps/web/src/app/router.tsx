import type { ComponentType } from "react";
import { createBrowserRouter, type RouteObject } from "react-router";
import { RouteError } from "./app-error.js";
import { AppShell } from "./app-shell.js";
import { PlaceholderScreen } from "./placeholder-screen.js";
import { RedirectIfSignedIn, RequireAuth, RequireOnboarded, RootRedirect } from "./route-guards.js";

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
      {
        element: <RedirectIfSignedIn />,
        children: [
          {
            path: "/signin",
            lazy: lazyScreen(() => import("../screens/signin/signin-screen.js"), "SignInScreen"),
          },
        ],
      },
      {
        element: <RequireAuth />,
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
                element: <AppShell />,
                children: [
                  {
                    path: "/dashboard",
                    lazy: lazyScreen(
                      () => import("../screens/dashboard/dashboard-screen.js"),
                      "DashboardScreen",
                    ),
                  },
                  { path: "/plan", element: <PlaceholderScreen titleKey="plan" inShell /> },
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
