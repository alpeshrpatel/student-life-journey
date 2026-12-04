import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type JSX, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { expectNoAxeViolations } from "../test/axe.js";
import { Dialog } from "./dialog.js";

function Harness({
  dismissible = true,
  onOpenChange = () => undefined,
}: {
  dismissible?: boolean;
  onOpenChange?: (open: boolean) => void;
}): JSX.Element {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
        }}
      >
        Open
      </button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          onOpenChange(next);
          setOpen(next);
        }}
        title="Paste a listing"
        description="We read it once and do not keep it."
        dismissible={dismissible}
        actions={
          <>
            <button type="button">Cancel</button>
            <button type="button">Read it</button>
          </>
        }
      >
        <label>
          Listing text
          <input />
        </label>
      </Dialog>
    </>
  );
}

describe("Dialog", () => {
  it("AC1: opens a named dialog and moves focus inside", async () => {
    const u = userEvent.setup();
    render(<Harness />);
    await u.click(screen.getByRole("button", { name: "Open" }));
    const dialog = await screen.findByRole("dialog", { name: "Paste a listing" });
    expect(dialog).toHaveAccessibleDescription("We read it once and do not keep it.");
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it("AC2: Tab from the last control wraps to the first", async () => {
    const u = userEvent.setup();
    render(<Harness />);
    await u.click(screen.getByRole("button", { name: "Open" }));
    await screen.findByRole("dialog");
    const first = screen.getByRole("button", { name: "Close" });
    screen.getByRole("button", { name: "Read it" }).focus();
    await u.tab();
    expect(first).toHaveFocus();
  });

  it("AC3: Escape and the close button each report one close", async () => {
    const u = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Harness onOpenChange={onOpenChange} />);
    await u.click(screen.getByRole("button", { name: "Open" }));
    await screen.findByRole("dialog");
    await u.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    await u.click(screen.getByRole("button", { name: "Open" }));
    await u.click(await screen.findByRole("button", { name: "Close" }));
    expect(onOpenChange).toHaveBeenCalledTimes(2);
  });

  it("AC4: not dismissible → no close button, Escape and overlay clicks do nothing", async () => {
    const u = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Harness dismissible={false} onOpenChange={onOpenChange} />);
    await u.click(screen.getByRole("button", { name: "Open" }));
    await screen.findByRole("dialog");
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
    await u.keyboard("{Escape}");
    const overlay = document.querySelector(".dialog-overlay");
    expect(overlay).not.toBeNull();
    if (overlay !== null) await u.pointer({ keys: "[MouseLeft]", target: overlay });
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("AC5: closing returns focus to the opener", async () => {
    const u = userEvent.setup();
    render(<Harness />);
    const opener = screen.getByRole("button", { name: "Open" });
    await u.click(opener);
    await screen.findByRole("dialog");
    await u.keyboard("{Escape}");
    await vi.waitFor(() => {
      expect(opener).toHaveFocus();
    });
  });

  it("has no axe violations while open", async () => {
    const u = userEvent.setup();
    render(<Harness />);
    await u.click(screen.getByRole("button", { name: "Open" }));
    await screen.findByRole("dialog");
    await expectNoAxeViolations(document.body);
  });
});
