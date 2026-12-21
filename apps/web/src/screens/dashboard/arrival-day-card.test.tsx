import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { expectNoAxeViolations } from "../../test/axe.js";
import { ArrivalDayCard, isArrivalWindow } from "./arrival-day-card.js";

const show = () =>
  render(
    <MemoryRouter>
      <ArrivalDayCard destination="Phoenix, United States" arrivalDate="2026-12-27" />
    </MemoryRouter>,
  );

describe("ArrivalDayCard", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("shows on arrival day and the day before, not earlier or later", () => {
    expect([-1, 0, 1, 2, 12].map(isArrivalWindow)).toEqual([false, true, true, false, false]);
  });

  it("offers the emergency number as a phone link and the first 24 hours", () => {
    show();
    expect(screen.getByRole("link", { name: /Emergency number: 911/ })).toHaveAttribute(
      "href",
      "tel:911",
    );
    expect(screen.getByRole("link", { name: "Open your first 24 hours" })).toHaveAttribute(
      "href",
      "/plan",
    );
  });

  it("keeps the notes on this device and brings them back", async () => {
    const user = userEvent.setup();
    const first = show();
    await user.type(screen.getByLabelText("First-night address"), "12 Oak St");
    expect(localStorage.getItem("slj.arrivalDay.2026-12-27")).toContain("12 Oak St");
    first.unmount();
    show();
    expect(screen.getByLabelText("First-night address")).toHaveValue("12 Oak St");
  });

  it("has no accessibility violations", async () => {
    const { container } = show();
    await expectNoAxeViolations(container);
  });
});
