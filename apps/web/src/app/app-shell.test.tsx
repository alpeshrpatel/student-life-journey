import type { MeResponse } from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NAV_ITEMS } from "./navigation.js";
import { routes } from "./router.js";
import { SessionProvider } from "./session.js";
import { ToastProvider } from "../ui/toast.js";
import { aLegal, aProfile } from "../test/profile.js";

const { me, config } = vi.hoisted(() => ({
  me: vi.fn<() => Promise<MeResponse>>(),
  config: vi.fn(),
}));

vi.mock("../lib/api.js", () => ({ api: { me, config } }));
vi.mock("../lib/auth-client.js", () => ({ authClient: { signOut: vi.fn() } }));

async function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <SessionProvider>
          <RouterProvider router={router} />
        </SessionProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
  await screen.findAllByRole("navigation", { name: "Primary" });
  return router;
}

const tabs = () => document.querySelector<HTMLElement>('nav[data-nav="tabs"]');
const sidebar = () => document.querySelector<HTMLElement>('nav[data-nav="sidebar"]');

function linkNames(nav: HTMLElement | null): string[] {
  if (nav === null) throw new Error("nav missing");
  return within(nav)
    .getAllByRole("link")
    .map((link) => link.textContent);
}

describe("AppShell", () => {
  beforeEach(() => {
    me.mockReset();
    config.mockReset();
    config.mockRejectedValue(new Error("offline"));
    me.mockResolvedValue({
      user: { id: "u_1", email: "alex@example.com", name: "Alex Rivera", image: null },
      onboarded: true,
      profile: aProfile,
      legal: aLegal,
    });
  });

  it("AC1: five tabs and five sidebar links while the concierge is off", async () => {
    await renderAt("/dashboard");
    expect(linkNames(tabs())).toEqual(["Home", "Plan", "Tasks", "Housing", "Places"]);
    expect(linkNames(sidebar())).toEqual(["Home", "Plan", "Tasks", "Housing", "Places"]);
  });

  it("shows Chat and Concierge once the concierge flag is on, in NAV_ITEMS order", async () => {
    config.mockResolvedValue({
      flags: { conciergeEnabled: true },
      legal: { privacyVersion: "1", termsVersion: "1" },
      minClientVersion: "0.0.0",
      signIn: { google: false },
    });
    await renderAt("/dashboard");
    await vi.waitFor(() =>
      expect(linkNames(tabs())).toEqual(["Home", "Plan", "Tasks", "Housing", "Places", "Chat"]),
    );
    expect(linkNames(sidebar())).toEqual([
      "Home",
      "Plan",
      "Tasks",
      "Housing",
      "Places",
      "Concierge",
    ]);
    expect(NAV_ITEMS.map((item) => item.id)).toEqual([
      "home",
      "plan",
      "tasks",
      "housing",
      "places",
      "concierge",
    ]);
  });

  it("shows a guest as Guest, never the placeholder address", async () => {
    me.mockResolvedValue({
      user: {
        id: "u_2",
        email: "temp-abc@guest.landed.invalid",
        name: null,
        image: null,
        isGuest: true,
      },
      onboarded: true,
      profile: aProfile,
      legal: aLegal,
    });
    await renderAt("/dashboard");
    const block = within(screen.getByRole("complementary")).getByRole("link", { name: "Settings" });
    expect(block).toHaveTextContent("Guest");
    expect(block).toHaveTextContent("Your plan is saved in this browser");
    expect(block).not.toHaveTextContent("guest.landed.invalid");
  });

  it("puts the screen name in the tab title", async () => {
    await renderAt("/tasks");
    expect(document.title).toBe("Tasks · Student Life Journey");
  });

  it("both navs are labelled and responsive (tabs below lg, sidebar from lg)", async () => {
    await renderAt("/dashboard");
    expect(tabs()).toHaveAttribute("aria-label", "Primary");
    expect(tabs()?.className).toContain("lg:hidden");
    expect(sidebar()?.closest("aside")?.className).toContain("lg:flex");
  });

  it("AC2: on /plan the Plan link is aria-current=page in both navs", async () => {
    await renderAt("/plan");
    for (const nav of [tabs(), sidebar()]) {
      if (nav === null) throw new Error("nav missing");
      expect(within(nav).getByRole("link", { name: "Plan" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      expect(within(nav).getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
    }
  });

  it("AC3: the first Tab focuses Skip to content, which moves focus to main", async () => {
    const user = userEvent.setup();
    await renderAt("/dashboard");
    await user.tab();
    const skip = screen.getByRole("link", { name: "Skip to content" });
    expect(skip).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("AC4: Housing has a mobile tab, active on /housing, with an even grid", async () => {
    await renderAt("/housing");
    const nav = tabs();
    if (nav === null) throw new Error("nav missing");
    expect(within(nav).getByRole("link", { name: "Housing" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(nav.querySelector("ul")?.className).toContain("auto-cols-fr");
  });

  it("shows the user block linking to Settings and moves focus to main on navigation", async () => {
    const user = userEvent.setup();
    await renderAt("/dashboard");
    const aside = screen.getByRole("complementary");
    const block = within(aside).getByRole("link", { name: "Settings" });
    expect(block).toHaveAttribute("href", "/settings");
    expect(block).toHaveTextContent("alex@example.com");
    const nav = sidebar();
    if (nav === null) throw new Error("nav missing");
    await user.click(within(nav).getByRole("link", { name: "Tasks" }));
    expect(await screen.findByRole("heading", { name: "Tasks" })).toBeInTheDocument();
    // Focus moves in an effect after the route renders, so wait for it instead of racing it.
    await vi.waitFor(() => expect(screen.getByRole("main")).toHaveFocus());
  });
});
