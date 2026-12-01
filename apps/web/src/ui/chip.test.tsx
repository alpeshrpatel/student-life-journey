import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Chip, ChipGroup } from "./chip.js";
import source from "./chip.tsx?raw";

describe("Chip", () => {
  it("AC3: click or Space toggles and aria-checked reflects selected", async () => {
    const onToggle = vi.fn();
    const { rerender } = render(
      <ChipGroup label="Transport">
        <Chip selected={false} onToggle={onToggle}>
          Bus
        </Chip>
      </ChipGroup>,
    );
    const chip = screen.getByRole("checkbox", { name: "Bus" });
    expect(chip).toHaveAttribute("aria-checked", "false");
    await userEvent.click(chip);
    expect(onToggle).toHaveBeenCalledTimes(1);
    chip.focus();
    await userEvent.keyboard(" ");
    expect(onToggle).toHaveBeenCalledTimes(2);
    rerender(
      <ChipGroup label="Transport">
        <Chip selected onToggle={onToggle}>
          Bus
        </Chip>
      </ChipGroup>,
    );
    expect(screen.getByRole("checkbox", { name: "Bus" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("group", { name: "Transport" })).toBeInTheDocument();
  });

  it("AC4: a disabled chip does not toggle", async () => {
    const onToggle = vi.fn();
    render(
      <Chip selected={false} onToggle={onToggle} disabled>
        Car
      </Chip>,
    );
    await userEvent.click(screen.getByRole("checkbox", { name: "Car" }));
    expect(onToggle).not.toHaveBeenCalled();
  });

  it("radio mode exposes role radio", () => {
    render(
      <ChipGroup label="Category" role="radiogroup">
        <Chip mode="radio" selected onToggle={() => undefined} icon={<span>*</span>}>
          Grocery
        </Chip>
      </ChipGroup>,
    );
    expect(screen.getByRole("radiogroup", { name: "Category" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Grocery" })).toHaveAttribute("aria-checked", "true");
  });

  it("AC5: has no hex colours and no rounded-full", () => {
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).not.toContain("rounded-full");
  });
});
