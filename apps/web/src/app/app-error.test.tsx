import * as Sentry from "@sentry/react";
import { render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RouteError } from "./app-error.js";
import { routes } from "./router.js";

vi.mock("@sentry/react", () => ({ captureException: vi.fn() }));

const failure = new Error("render failed");

function Broken(): never {
  throw failure;
}

describe("RouteError", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows the failure state with Reload and reports the error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const router = createMemoryRouter([
      { path: "/", element: <Broken />, errorElement: <RouteError /> },
    ]);
    render(<RouterProvider router={router} />);
    expect(
      await screen.findByRole("heading", { name: "Something went wrong on our side." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reload" })).toBeInTheDocument();
    await waitFor(() => expect(vi.mocked(Sentry.captureException)).toHaveBeenCalledWith(failure));
  });

  it("is the error screen for every app route", () => {
    expect(routes).toHaveLength(1);
    expect(routes[0]?.errorElement).toBeDefined();
  });
});
