import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { expectNoAxeViolations } from "../test/axe.js";
import { Checkbox } from "./checkbox.js";

describe("Checkbox", () => {
  it("is a native checkbox labelled by its visible label", async () => {
    const { container } = render(<Checkbox checked={false} onChange={vi.fn()} label="Accept" />);
    const box = screen.getByRole("checkbox", { name: "Accept" });
    expect(box.tagName).toBe("INPUT");
    expect(screen.getByText("Accept")).not.toHaveClass("sr-only");
    expect(container.querySelector('[role="checkbox"]')).toBeNull();
    await expectNoAxeViolations(container);
  });

  it("hideLabel keeps the name for screen readers only", () => {
    render(<Checkbox checked onChange={vi.fn()} label="Done" hideLabel />);
    expect(screen.getByRole("checkbox", { name: "Done" })).toBeChecked();
    expect(screen.getByText("Done")).toHaveClass("sr-only");
  });

  it("click and Space report the next value", async () => {
    const onChange = vi.fn();
    render(<Checkbox checked={false} onChange={onChange} label="Accept" />);
    const box = screen.getByRole("checkbox", { name: "Accept" });
    await userEvent.click(box);
    expect(onChange).toHaveBeenLastCalledWith(true);
    box.focus();
    await userEvent.keyboard(" ");
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("disabled does not toggle", async () => {
    const onChange = vi.fn();
    render(<Checkbox checked={false} onChange={onChange} label="Accept" disabled />);
    const box = screen.getByRole("checkbox", { name: "Accept" });
    expect(box).toBeDisabled();
    await userEvent.click(box);
    expect(onChange).not.toHaveBeenCalled();
  });
});
