import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { MoveInMoney } from "./move-in-money.js";

describe("MoveInMoney", () => {
  it("adds the lines with the buffer and rates what you have set aside", async () => {
    const user = userEvent.setup();
    render(<MoveInMoney currency="USD" locale="en-US" housingMinor={200_000} />);
    await user.type(screen.getByLabelText("Flights"), "800");
    expect(screen.getByText("$3,080")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Cash you have set aside"), "2000");
    expect(screen.getByText(/^Short by \$1,080/)).toBeInTheDocument();
    await user.clear(screen.getByLabelText("Cash you have set aside"));
    await user.type(screen.getByLabelText("Cash you have set aside"), "3080");
    expect(screen.getByText(/^Comfortable/)).toBeInTheDocument();
  });
});
