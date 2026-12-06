import type { NotificationListResponse } from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, useLocation } from "react-router";
import { RouterProvider } from "react-router/dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoAxeViolations } from "../test/axe.js";
import { NotificationBell } from "./notification-bell.js";

const { listNotifications, markNotificationRead, markAllNotificationsRead } = vi.hoisted(() => ({
  listNotifications: vi.fn<() => Promise<NotificationListResponse>>(),
  markNotificationRead: vi.fn<(id: string) => Promise<void>>(),
  markAllNotificationsRead: vi.fn<() => Promise<void>>(),
}));
vi.mock("../lib/api.js", () => ({
  api: { listNotifications, markNotificationRead, markAllNotificationsRead },
}));

const item = (
  id: string,
  over: Partial<NotificationListResponse["notifications"][number]> = {},
) => ({
  id,
  key: id,
  title: `Title ${id}`,
  body: `Body ${id}`,
  actionUrl: "/plan?phase=before",
  read: false,
  createdAt: new Date(Date.now() - 2 * 60 * 60_000).toISOString(),
  ...over,
});

function Where() {
  const location = useLocation();
  return <p data-testid="where">{location.pathname + location.search}</p>;
}

function setup() {
  const router = createMemoryRouter([
    {
      path: "/",
      element: (
        <>
          <NotificationBell />
          <Where />
        </>
      ),
    },
    { path: "/plan", element: <Where /> },
  ]);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { view, router };
}

describe("NotificationBell (S-R2-034)", () => {
  beforeEach(() => {
    for (const fn of [listNotifications, markNotificationRead, markAllNotificationsRead])
      fn.mockReset();
    markNotificationRead.mockResolvedValue(undefined);
    markAllNotificationsRead.mockResolvedValue(undefined);
  });

  it("AC1: two unread reminders show in the name and as a marker", async () => {
    listNotifications.mockResolvedValue({ notifications: [item("a"), item("b")], unreadCount: 2 });
    setup();
    expect(
      await screen.findByRole("button", { name: "Notifications, 2 unread" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("unread-marker")).toBeInTheDocument();
  });

  it("with nothing unread the name is plain and there is no marker", async () => {
    listNotifications.mockResolvedValue({
      notifications: [item("a", { read: true })],
      unreadCount: 0,
    });
    setup();
    expect(await screen.findByRole("button", { name: "Notifications" })).toBeInTheDocument();
    expect(screen.queryByTestId("unread-marker")).toBeNull();
  });

  it("AC2: opening an item marks it read, closes the panel and goes to its page", async () => {
    listNotifications.mockResolvedValue({ notifications: [item("a")], unreadCount: 1 });
    setup();
    await userEvent.click(await screen.findByRole("button", { name: "Notifications, 1 unread" }));
    const dialog = await screen.findByRole("dialog", { name: "Reminders" });
    expect(within(dialog).getByText("2 hours ago")).toBeInTheDocument();
    expect(within(dialog).getByText("New")).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: /Title a/ }));
    await waitFor(() => expect(markNotificationRead).toHaveBeenCalledWith("a"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() =>
      expect(screen.getByTestId("where")).toHaveTextContent("/plan?phase=before"),
    );
  });

  it("AC3: Mark all read sends one request and clears the marker", async () => {
    listNotifications
      .mockResolvedValueOnce({ notifications: [item("a"), item("b")], unreadCount: 2 })
      .mockResolvedValue({
        notifications: [item("a", { read: true }), item("b", { read: true })],
        unreadCount: 0,
      });
    setup();
    await userEvent.click(await screen.findByRole("button", { name: "Notifications, 2 unread" }));
    await userEvent.click(await screen.findByRole("button", { name: "Mark all read" }));
    expect(markAllNotificationsRead).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByTestId("unread-marker")).toBeNull());
    expect(screen.queryByRole("button", { name: "Mark all read" })).toBeNull();
  });

  it("AC4: with no reminders it says so", async () => {
    listNotifications.mockResolvedValue({ notifications: [], unreadCount: 0 });
    setup();
    await userEvent.click(await screen.findByRole("button", { name: "Notifications" }));
    expect(await screen.findByText("No reminders yet.")).toBeInTheDocument();
    expect(screen.getByText(/We'll remind you about the few things/)).toBeInTheDocument();
  });

  it("AC5: a corrupted link to another site is not followed", async () => {
    listNotifications.mockResolvedValue({
      notifications: [item("a", { actionUrl: "//evil.example" })],
      unreadCount: 1,
    });
    setup();
    await userEvent.click(await screen.findByRole("button", { name: "Notifications, 1 unread" }));
    await userEvent.click(await screen.findByRole("button", { name: /Title a/ }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByTestId("where")).toHaveTextContent("/");
    expect(screen.getByTestId("where")).not.toHaveTextContent("evil");
  });

  it("AC6: the open panel has no accessibility violations and Escape returns focus to the bell", async () => {
    listNotifications.mockResolvedValue({ notifications: [item("a")], unreadCount: 1 });
    setup();
    const bell = await screen.findByRole("button", { name: "Notifications, 1 unread" });
    await userEvent.click(bell);
    const dialog = await screen.findByRole("dialog", { name: "Reminders" });
    await expectNoAxeViolations(dialog);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(bell).toHaveFocus();
  });
});
