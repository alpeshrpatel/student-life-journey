import { createBrowserRouter, type RouteObject } from "react-router";
import { DashboardScreen } from "../screens/dashboard/dashboard-screen.js";
import { PrivacyScreen } from "../screens/legal/privacy-screen.js";
import { TermsScreen } from "../screens/legal/terms-screen.js";
import { HousingScreen } from "../screens/housing/housing-screen.js";
import { PlacesScreen } from "../screens/places/places-screen.js";
import { OnboardingScreen } from "../screens/onboarding/onboarding-screen.js";
import { SettingsScreen } from "../screens/settings/settings-screen.js";
import { SignInScreen } from "../screens/signin/signin-screen.js";
import { TasksScreen } from "../screens/tasks/tasks-screen.js";
import { RouteError } from "./app-error.js";
import { AppShell } from "./app-shell.js";
import { PlaceholderScreen } from "./placeholder-screen.js";
import { RedirectIfSignedIn, RequireAuth, RequireOnboarded, RootRedirect } from "./route-guards.js";

export const routes: RouteObject[] = [
  {
    // One error screen for every route.
    errorElement: <RouteError />,
    children: [
      // Public documents: readable signed out and signed in.
      { path: "/legal/privacy", element: <PrivacyScreen /> },
      { path: "/legal/terms", element: <TermsScreen /> },
      {
        element: <RedirectIfSignedIn />,
        children: [{ path: "/signin", element: <SignInScreen /> }],
      },
      {
        element: <RequireAuth />,
        children: [
          { path: "/onboarding", element: <OnboardingScreen /> },
          {
            element: <RequireOnboarded />,
            children: [
              {
                element: <AppShell />,
                children: [
                  { path: "/dashboard", element: <DashboardScreen /> },
                  { path: "/plan", element: <PlaceholderScreen titleKey="plan" inShell /> },
                  { path: "/tasks", element: <TasksScreen /> },
                  { path: "/housing", element: <HousingScreen /> },
                  { path: "/places", element: <PlacesScreen /> },
                  {
                    path: "/concierge",
                    element: <PlaceholderScreen titleKey="concierge" inShell />,
                  },
                  { path: "/settings", element: <SettingsScreen /> },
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
