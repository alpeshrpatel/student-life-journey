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

const { me } = vi.hoisted(() => ({ me: vi.fn<() => Promise<MeResponse>>() }));

vi.mock("../lib/api.js", () => ({ api: { me } }));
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
    me.mockResolvedValue({
      user: { id: "u_1", email: "alex@example.com", name: "Alex Rivera", image: null },
      onboarded: true,
      profile: aProfile,
      legal: aLegal,
    });
  });

  it("AC1: six tabs and six sidebar links, in NAV_ITEMS order", async () => {
    await renderAt("/dashboard");
    expect(linkNames(tabs())).toEqual(["Home", "Plan", "Tasks", "Housing", "Places", "Chat"]);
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

  it("AC4: Housing has a mobile tab, active on /housing, with the six-column grid", async () => {
    await renderAt("/housing");
    const nav = tabs();
    if (nav === null) throw new Error("nav missing");
    expect(within(nav).getByRole("link", { name: "Housing" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(nav.querySelector("ul")?.className).toContain("grid-cols-6");
  });

  it("shows the user block linking to Settings and moves focus to main on navigation", async () => {
    const user = userEvent.setup();
    await renderAt("/dashboard");
    const block = screen.getByRole("link", { name: /alex@example\.com/ });
    expect(block).toHaveAttribute("href", "/settings");
    const nav = sidebar();
    if (nav === null) throw new Error("nav missing");
    await user.click(within(nav).getByRole("link", { name: "Tasks" }));
    expect(await screen.findByRole("heading", { name: "Tasks" })).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveFocus();
  });
});
