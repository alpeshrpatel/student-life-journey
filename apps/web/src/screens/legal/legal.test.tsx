import type { ConfigResponse } from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@slj/api-client";
import { SessionProvider } from "../../app/session.js";
import { routes } from "../../app/router.js";
import { expectNoAxeViolations } from "../../test/axe.js";
import en from "../../i18n/locales/en/legal.json";

const { config } = vi.hoisted(() => ({ config: vi.fn<() => Promise<ConfigResponse>>() }));
vi.mock("../../lib/api.js", () => ({
  api: {
    config,
    me: () => Promise.reject(new ApiClientError(401, "UNAUTHENTICATED", "Sign in required")),
  },
}));
// Open access: the app tries a guest session; legal pages must render whether or not it starts.
vi.mock("../../lib/auth-client.js", () => ({
  authClient: { signIn: { anonymous: () => new Promise(() => undefined) } },
}));

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <RouterProvider router={router} />
      </SessionProvider>
    </QueryClientProvider>,
  );
  return { router, ...view };
}

describe("legal pages", () => {
  beforeEach(() => {
    config.mockReset();
    config.mockResolvedValue({
      flags: {},
      minClientVersion: "0.0.0",
      legal: { privacyVersion: "2026-11-beta", termsVersion: "2026-11-beta" },
      signIn: { google: false },
    });
  });

  it.each([
    ["/legal/privacy", "Privacy Notice"],
    ["/legal/terms", "Terms of Use"],
  ])("AC1: %s renders without a session, with version and beta lines", async (path, title) => {
    open(path);
    expect(await screen.findByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    expect(await screen.findByText("Version 2026-11-beta")).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent(
      "Beta draft. This text will be reviewed before public launch.",
    );
    expect(screen.getAllByRole("heading", { level: 2 }).length).toBeGreaterThanOrEqual(8);
  });

  it("the privacy notice names its processors and what it does not collect", async () => {
    open("/legal/privacy");
    await screen.findByRole("heading", { level: 1 });
    for (const name of ["Cloudflare", "Google", "Geoapify", "Sentry", "PostHog"]) {
      expect(screen.getAllByText(new RegExp(name)).length).toBeGreaterThan(0);
    }
    expect(screen.getByRole("heading", { name: "What we do not collect" })).toBeInTheDocument();
  });

  // AC2 (links from the sign-in screen) moved with open access: the onboarding consent line now
  // carries both links, covered in onboarding-screen.test.tsx.

  it("AC4: only the allowed placeholders remain", () => {
    const text = JSON.stringify(en);
    expect(text.toLowerCase()).not.toContain("lorem");
    const brackets = text.match(/\[[A-Z/ ]+\]/g) ?? [];
    expect(new Set(brackets)).toEqual(new Set(["[FOUNDER/LAWYER REVIEW]"]));
    expect(text.match(/\{[A-Z_]+\}/g)).toBeNull(); // {CONTACT_EMAIL} lives in the layout only
  });

  it.each(["/legal/privacy", "/legal/terms"])("AC5: %s has no axe violations", async (path) => {
    const { container } = open(path);
    await screen.findByRole("heading", { level: 1 });
    await expectNoAxeViolations(container);
  });
});
