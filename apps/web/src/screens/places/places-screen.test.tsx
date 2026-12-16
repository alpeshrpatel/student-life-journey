import { ApiClientError } from "@slj/api-client";
import type {
  EssentialPlacesResponse,
  MeResponse,
  SavePlaceRequest,
  SavedPlaceDto,
  SavedPlacesResponse,
} from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoAxeViolations } from "../../test/axe.js";
import { aLegal, aProfile } from "../../test/profile.js";
import { ToastProvider, ToastViewport } from "../../ui/toast.js";
import { PlacesScreen } from "./places-screen.js";

const { essentialPlaces, listSavedPlaces, savePlace, removeSavedPlace, me } = vi.hoisted(() => ({
  essentialPlaces: vi.fn<(c: string) => Promise<EssentialPlacesResponse>>(),
  listSavedPlaces: vi.fn<() => Promise<SavedPlacesResponse>>(),
  savePlace: vi.fn<(p: SavePlaceRequest) => Promise<SavedPlaceDto>>(),
  removeSavedPlace: vi.fn<(id: string) => Promise<void>>(),
  me: vi.fn<() => Promise<MeResponse>>(),
}));
vi.mock("../../lib/api.js", () => ({
  api: { essentialPlaces, listSavedPlaces, savePlace, removeSavedPlace, me },
}));

const user = { id: "u_1", email: "alex@example.com", name: "Alex", image: null };
const place = (n: number, over: Partial<SavePlaceRequest> = {}) => ({
  provider: "geoapify",
  externalId: `p${String(n)}`,
  name: `Corner Market ${String(n)}`,
  category: "GROCERY" as const,
  address: `${String(n)} Example Way`,
  lat: 33.45,
  lng: -112.07,
  ...over,
});
const response = (over: Partial<EssentialPlacesResponse> = {}): EssentialPlacesResponse => ({
  category: "GROCERY",
  status: "ok",
  places: [
    { ...place(1), distanceMeters: 450 },
    { ...place(2), distanceMeters: 800 },
    { ...place(3), distanceMeters: 1200 },
  ],
  nearLabel: "Downtown Phoenix",
  source: "Geoapify · OpenStreetMap",
  demo: false,
  fetchedAt: "2030-04-01T10:00:00.000Z",
  ...over,
});
const savedDto = (p: SavePlaceRequest, id = "s1"): SavedPlaceDto => ({
  ...p,
  id,
  savedAt: "2030-04-01T10:00:00.000Z",
});

function renderScreen(path = "/places") {
  const router = createMemoryRouter(
    [
      {
        path: "/places",
        // The app shell provides <main>.
        element: (
          <main>
            <PlacesScreen />
          </main>
        ),
      },
      { path: "/settings", element: <p>Settings page</p> },
    ],
    { initialEntries: [path] },
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <RouterProvider router={router} />
        <ToastViewport />
      </ToastProvider>
    </QueryClientProvider>,
  );
  return router;
}

describe("PlacesScreen (S-R1-079)", () => {
  beforeEach(() => {
    for (const m of [essentialPlaces, listSavedPlaces, savePlace, removeSavedPlace, me])
      m.mockReset();
    essentialPlaces.mockResolvedValue(response());
    listSavedPlaces.mockResolvedValue({ places: [] });
    me.mockResolvedValue({ user, onboarded: true, profile: aProfile, legal: aLegal });
  });

  it("AC1: three rows in the given order with distances and a maps link named for the place", async () => {
    renderScreen();
    const list = await screen.findByRole("list", { name: "Grocery places" });
    const rows = within(list).getAllByRole("listitem");
    expect(rows).toHaveLength(3);
    expect(rows[0]).toHaveTextContent("Corner Market 1");
    expect(rows[0]).toHaveTextContent("~450 m");
    expect(rows[2]).toHaveTextContent("~1.2 km");
    const link = screen.getByRole("link", {
      name: "Open in Maps: Corner Market 1, opens another app",
    });
    expect(link).toHaveAttribute(
      "href",
      "https://www.google.com/maps/search/?api=1&query=33.45,-112.07",
    );
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText("Near Downtown Phoenix")).toBeInTheDocument();
  });

  it("AC2: choosing Pharmacy requests that category and keeps it in the URL", async () => {
    const u = userEvent.setup();
    const router = renderScreen();
    await screen.findByRole("list", { name: "Grocery places" });
    essentialPlaces.mockResolvedValue(response({ category: "PHARMACY" }));
    await u.click(screen.getByRole("radio", { name: "Pharmacy" }));
    await vi.waitFor(() => expect(essentialPlaces).toHaveBeenCalledWith("PHARMACY"));
    expect(router.state.location.search).toBe("?category=PHARMACY");
    expect(screen.getByRole("radio", { name: "Pharmacy" })).toBeChecked();
  });

  it("starts on the category in the URL", async () => {
    essentialPlaces.mockResolvedValue(response({ category: "TRANSIT" }));
    renderScreen("/places?category=TRANSIT");
    await screen.findByRole("list", { name: "Transit places" });
    expect(essentialPlaces).toHaveBeenCalledWith("TRANSIT");
  });

  it("AC3: Save sends a POST, shows the toast and the toggle is pressed; pressing again sends DELETE", async () => {
    const u = userEvent.setup();
    savePlace.mockResolvedValue(savedDto(place(1)));
    removeSavedPlace.mockResolvedValue(undefined);
    renderScreen();
    await screen.findByRole("list", { name: "Grocery places" });
    // What the server will return once the save has landed.
    listSavedPlaces.mockResolvedValue({ places: [savedDto(place(1))] });
    await u.click(screen.getByRole("button", { name: "Save Corner Market 1" }));
    expect(savePlace).toHaveBeenCalledWith(place(1));
    expect(await screen.findByText("Saved for offline")).toBeInTheDocument();
    const pressed = await screen.findByRole("button", {
      name: "Remove Corner Market 1 from saved",
    });
    expect(pressed).toHaveAttribute("aria-pressed", "true");
    await u.click(pressed);
    expect(removeSavedPlace).toHaveBeenCalledWith("s1");
    expect(await screen.findByText("Removed")).toBeInTheDocument();
  });

  it("the 50-place limit shows its toast and the toggle goes back", async () => {
    const u = userEvent.setup();
    savePlace.mockRejectedValue(new ApiClientError(409, "CONFLICT", "limit"));
    renderScreen();
    await screen.findByRole("list", { name: "Grocery places" });
    await u.click(screen.getByRole("button", { name: "Save Corner Market 1" }));
    expect(await screen.findByText("You can save up to 50 places.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save Corner Market 1" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("AC4: demo mode shows the demo banner and no live credit", async () => {
    essentialPlaces.mockResolvedValue(response({ demo: true, source: "Demo data" }));
    renderScreen();
    expect(
      await screen.findByText("Demo mode — these are labelled sample results."),
    ).toBeInTheDocument();
    expect(screen.getByText(/Source: Demo data/)).toBeInTheDocument();
    expect(screen.queryByText(/Powered by/)).toBeNull();
  });

  it("AC5: no_location shows Update destination and no rows", async () => {
    essentialPlaces.mockResolvedValue(
      response({ status: "no_location", places: [], source: null }),
    );
    renderScreen();
    expect(
      await screen.findByText("We couldn't place your destination on the map."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Update destination" })).toHaveAttribute(
      "href",
      "/settings",
    );
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });

  it("AC6: the live source carries the Geoapify and OpenStreetMap credit with both links", async () => {
    renderScreen();
    await screen.findByRole("list", { name: "Grocery places" });
    expect(screen.getByText(/Source: Geoapify · OpenStreetMap · checked /)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Geoapify" })).toHaveAttribute(
      "href",
      "https://www.geoapify.com/",
    );
    expect(screen.getByRole("link", { name: "OpenStreetMap" })).toHaveAttribute(
      "href",
      "https://www.openstreetmap.org/copyright",
    );
  });

  it("AC7: imperial units show miles", async () => {
    me.mockResolvedValue({
      user,
      onboarded: true,
      profile: { ...aProfile, units: "imperial" },
      legal: aLegal,
    });
    renderScreen();
    await screen.findByRole("list", { name: "Grocery places" });
    await vi.waitFor(() => expect(screen.getByText("~0.3 mi")).toBeInTheDocument());
  });

  it("AC8: the populated screen has no axe violations", async () => {
    renderScreen();
    await screen.findByRole("list", { name: "Grocery places" });
    await expectNoAxeViolations(document.body);
  });

  it("unavailable explains itself and shows the saved places of that category", async () => {
    listSavedPlaces.mockResolvedValue({
      places: [savedDto(place(9, { name: "My Pharmacy", category: "GROCERY" }))],
    });
    essentialPlaces.mockResolvedValue(
      response({ status: "unavailable", places: [], source: null }),
    );
    renderScreen();
    expect(
      await screen.findByText("Live search is busy — showing saved results."),
    ).toBeInTheDocument();
    expect(await screen.findByText("My Pharmacy")).toBeInTheDocument();
  });

  it("an empty category says so", async () => {
    essentialPlaces.mockResolvedValue(response({ places: [] }));
    renderScreen();
    expect(await screen.findByText("No results nearby for this category.")).toBeInTheDocument();
    expect(
      screen.getByText("Try another category or update your home area in Settings."),
    ).toBeInTheDocument();
  });

  it("a failed request offers Try again", async () => {
    essentialPlaces.mockRejectedValueOnce(new ApiClientError(500, "INTERNAL", "boom"));
    const u = userEvent.setup();
    renderScreen();
    expect(await screen.findByText("We couldn't load places.")).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("list", { name: "Grocery places" })).toBeInTheDocument();
  });

  it("the Saved view lists saved places without distances, and says when there are none", async () => {
    const u = userEvent.setup();
    listSavedPlaces.mockResolvedValue({ places: [savedDto(place(5))] });
    renderScreen("/places?category=SAVED");
    const list = await screen.findByRole("list", { name: "Saved places" });
    expect(within(list).getByText("Corner Market 5")).toBeInTheDocument();
    expect(within(list).queryByText(/~/)).toBeNull();
    expect(essentialPlaces).not.toHaveBeenCalled();
    listSavedPlaces.mockResolvedValue({ places: [] });
    await u.click(screen.getByRole("button", { name: "Remove Corner Market 5 from saved" }));
    removeSavedPlace.mockResolvedValue(undefined);
  });

  it("the Saved view empty state", async () => {
    renderScreen("/places?category=SAVED");
    expect(await screen.findByText("No saved places yet.")).toBeInTheDocument();
  });
});
