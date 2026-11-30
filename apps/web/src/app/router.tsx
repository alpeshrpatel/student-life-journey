import { createBrowserRouter, Navigate, type RouteObject } from "react-router";
import { PlaceholderScreen } from "./placeholder-screen.js";
import { RedirectIfSignedIn, RequireAuth, RequireOnboarded } from "./route-guards.js";

export const routes: RouteObject[] = [
  {
    element: <RedirectIfSignedIn />,
    children: [{ path: "/signin", element: <PlaceholderScreen titleKey="signin" /> }],
  },
  {
    element: <RequireAuth />,
    children: [
      { path: "/onboarding", element: <PlaceholderScreen titleKey="onboarding" /> },
      {
        element: <RequireOnboarded />,
        children: [
          { path: "/dashboard", element: <PlaceholderScreen titleKey="dashboard" /> },
          { path: "/plan", element: <PlaceholderScreen titleKey="plan" /> },
          { path: "/tasks", element: <PlaceholderScreen titleKey="tasks" /> },
          { path: "/housing", element: <PlaceholderScreen titleKey="housing" /> },
          { path: "/places", element: <PlaceholderScreen titleKey="places" /> },
          { path: "/concierge", element: <PlaceholderScreen titleKey="concierge" /> },
          { path: "/settings", element: <PlaceholderScreen titleKey="settings" /> },
        ],
      },
    ],
  },
  { path: "/", element: <Navigate to="/dashboard" replace /> },
  { path: "*", element: <PlaceholderScreen titleKey="notFound" /> },
];

export const router = createBrowserRouter(routes);
