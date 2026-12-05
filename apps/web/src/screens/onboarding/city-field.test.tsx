import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { CityField } from "./city-field.js";

const { autocompleteCity } = vi.hoisted(() => ({
  autocompleteCity:
    vi.fn<
      (q: string) => Promise<{ suggestions: { label: string; countryCode: string | null }[] }>
    >(),
}));
vi.mock("../../lib/api.js", () => ({ api: { autocompleteCity } }));

function Harness({ onEnter }: { onEnter?: () => void }) {
  const [value, setValue] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onEnter?.();
      }}
    >
      <label htmlFor="city">City</label>
      <CityField id="city" value={value} onChange={setValue} />
    </form>
  );
}

function setup(onEnter?: () => void) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Harness {...(onEnter === undefined ? {} : { onEnter })} />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

const PHOENIX = { label: "Phoenix, Arizona, United States", countryCode: "US" };

describe("CityField (S-R1-071)", () => {
  it("AC2: suggestions appear after the debounce and the keyboard fills the field", async () => {
    autocompleteCity.mockReset();
    autocompleteCity.mockResolvedValue({ suggestions: [PHOENIX] });
    const u = setup();
    const input = screen.getByRole("combobox", { name: "City" });
    await u.type(input, "pho");
    expect(await screen.findByRole("option", { name: PHOENIX.label })).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(autocompleteCity).toHaveBeenCalledTimes(1);
    await u.keyboard("{ArrowDown}{Enter}");
    expect(input).toHaveValue(PHOENIX.label);
    expect(screen.queryByRole("option")).toBeNull();
  });

  it("Enter on a chosen suggestion does not submit the form, Enter without one does", async () => {
    autocompleteCity.mockReset();
    autocompleteCity.mockResolvedValue({ suggestions: [PHOENIX] });
    const onEnter = vi.fn();
    const u = setup(onEnter);
    await u.type(screen.getByRole("combobox"), "pho");
    await screen.findByRole("option");
    await u.keyboard("{ArrowDown}{Enter}");
    expect(onEnter).not.toHaveBeenCalled();
    await u.keyboard("{Enter}");
    expect(onEnter).toHaveBeenCalledTimes(1);
  });

  it("Escape closes the list and ArrowUp wraps to the last option", async () => {
    autocompleteCity.mockReset();
    autocompleteCity.mockResolvedValue({
      suggestions: [
        PHOENIX,
        { label: "Phoenixville, Pennsylvania, United States", countryCode: "US" },
      ],
    });
    const u = setup();
    const input = screen.getByRole("combobox");
    await u.type(input, "pho");
    await screen.findAllByRole("option");
    await u.keyboard("{ArrowUp}");
    expect(screen.getAllByRole("option")[1]).toHaveAttribute("aria-selected", "true");
    await u.keyboard("{Escape}");
    expect(input).toHaveAttribute("aria-expanded", "false");
  });

  it("queries start at three characters", async () => {
    autocompleteCity.mockReset();
    autocompleteCity.mockResolvedValue({ suggestions: [] });
    const u = setup();
    await u.type(screen.getByRole("combobox"), "ph");
    await new Promise((r) => setTimeout(r, 450));
    expect(autocompleteCity).not.toHaveBeenCalled();
    await u.type(screen.getByRole("combobox"), "o");
    await vi.waitFor(() => expect(autocompleteCity).toHaveBeenCalledWith("pho"));
  });

  it("no matches says so and keeps the typed text", async () => {
    autocompleteCity.mockReset();
    autocompleteCity.mockResolvedValue({ suggestions: [] });
    const u = setup();
    await u.type(screen.getByRole("combobox"), "zzzz");
    expect(
      await screen.findByText("No matches — keep typing or use what you wrote"),
    ).toBeInTheDocument();
    expect(screen.getByRole("combobox")).toHaveValue("zzzz");
  });

  it("AC3: a failing lookup shows no error and the typed text stays", async () => {
    autocompleteCity.mockReset();
    autocompleteCity.mockRejectedValue(new Error("down"));
    const u = setup();
    await u.type(screen.getByRole("combobox"), "Phoenix");
    await vi.waitFor(() => expect(autocompleteCity).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByText(/No matches/)).toBeNull();
    expect(screen.getByRole("combobox")).toHaveValue("Phoenix");
  });
});
