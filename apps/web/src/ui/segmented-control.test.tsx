import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { SegmentedControl, type SegmentedOption } from "./segmented-control.js";
import source from "./segmented-control.tsx?raw";

type Status = "SEARCHING" | "SECURED" | "TEMPORARY";
const OPTIONS: SegmentedOption<Status>[] = [
  { value: "SEARCHING", label: "Searching" },
  { value: "SECURED", label: "Secured", meta: "Signed lease" },
  { value: "TEMPORARY", label: "Temporary" },
];

function Controlled(props: { variant?: "radio" | "tabs"; onChange?: (v: Status) => void }) {
  const [value, setValue] = useState<Status>("SEARCHING");
  return (
    <SegmentedControl
      label="Housing"
      options={OPTIONS}
      value={value}
      variant={props.variant ?? "radio"}
      idBase="housing"
      onChange={(next) => {
        props.onChange?.(next);
        setValue(next);
      }}
    />
  );
}

describe("SegmentedControl", () => {
  it("AC1: ArrowRight selects and focuses the next option, firing onChange once", async () => {
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    const group = screen.getByRole("radiogroup", { name: "Housing" });
    expect(group).toBeInTheDocument();
    await userEvent.tab();
    expect(screen.getByRole("radio", { name: "Searching" })).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    const secured = screen.getByRole("radio", { name: /Secured/ });
    expect(secured).toHaveFocus();
    expect(secured).toHaveAttribute("aria-checked", "true");
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("SECURED");
  });

  it("only the selected radio is tabbable", () => {
    render(<Controlled />);
    const radios = screen.getAllByRole("radio");
    expect(radios.map((radio) => radio.tabIndex)).toEqual([0, -1, -1]);
  });

  it("AC2: tabs variant uses tablist/tab, follows the value and End jumps to the last tab", async () => {
    render(<Controlled variant="tabs" />);
    expect(screen.getByRole("tablist", { name: "Housing" })).toBeInTheDocument();
    const first = screen.getByRole("tab", { name: "Searching" });
    expect(first).toHaveAttribute("aria-selected", "true");
    expect(first).toHaveAttribute("aria-controls", "housing-panel-SEARCHING");
    first.focus();
    await userEvent.keyboard("{End}");
    const last = screen.getByRole("tab", { name: "Temporary" });
    expect(last).toHaveFocus();
    expect(last).toHaveAttribute("aria-selected", "true");
    expect(first).toHaveAttribute("aria-selected", "false");
    await userEvent.keyboard("{Home}");
    expect(first).toHaveFocus();
  });

  it("AC5: has no hex colours and no rounded-full", () => {
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).not.toContain("rounded-full");
  });
});
