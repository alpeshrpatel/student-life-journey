import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProgressBar } from "./progress-bar.js";

describe("ProgressBar", () => {
  it("is a progressbar with its value and label", () => {
    render(<ProgressBar value={34} label="Housing" />);
    const bar = screen.getByRole("progressbar", { name: "Housing" });
    expect(bar).toHaveAttribute("aria-valuenow", "34");
    expect(bar).toHaveAttribute("aria-valuemin", "0");
    expect(bar).toHaveAttribute("aria-valuemax", "100");
  });

  it("clamps values outside 0 to 100 and survives NaN", () => {
    const { rerender } = render(<ProgressBar value={140} label="x" />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
    rerender(<ProgressBar value={-5} label="x" />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
    rerender(<ProgressBar value={Number.NaN} label="x" />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  });

  it("can show the value as text hidden from screen readers", () => {
    render(<ProgressBar value={60} label="x" showValue />);
    expect(screen.getByText("60%")).toHaveAttribute("aria-hidden", "true");
  });
});
