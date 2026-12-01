import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import "../i18n/index.js";
import { expectNoAxeViolations } from "../test/axe.js";
import { TaskRow, type TaskRowTask } from "./task-row.js";

const TASK: TaskRowTask = {
  id: "t1",
  title: "Connect to internet",
  reason: "Everything else needs a connection.",
  priority: "CRITICAL",
  phase: "FIRST_24_HOURS",
  status: "OPEN",
  source: "BASELINE",
  estimateMinutes: 15,
  dueDate: "2026-11-16",
};
const TODAY = "2026-11-10";

function renderRow(
  overrides: Partial<TaskRowTask> = {},
  props: Partial<Parameters<typeof TaskRow>[0]> = {},
) {
  const onToggleDone = vi.fn();
  const onToggleReason = vi.fn();
  const view = render(
    <TaskRow
      task={{ ...TASK, ...overrides }}
      expanded={false}
      onToggleDone={onToggleDone}
      onToggleReason={onToggleReason}
      today={TODAY}
      {...props}
    />,
  );
  return { ...view, onToggleDone, onToggleReason };
}

describe("TaskRow", () => {
  it("AC1: the checkbox asks for DONE on an open task and OPEN on a done one", async () => {
    const open = renderRow();
    await userEvent.click(screen.getByRole("checkbox", { name: "Complete: Connect to internet" }));
    expect(open.onToggleDone).toHaveBeenCalledWith("DONE");
    open.unmount();

    const done = renderRow({ status: "DONE" });
    await userEvent.click(screen.getByRole("checkbox", { name: "Reopen: Connect to internet" }));
    expect(done.onToggleDone).toHaveBeenCalledWith("OPEN");
  });

  it("AC2: the reason panel follows aria-expanded and aria-controls", async () => {
    const { onToggleReason, rerender } = renderRow();
    const toggle = screen.getByRole("button", { name: "Why is this important?" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText(TASK.reason ?? "")).toBeNull();
    await userEvent.click(toggle);
    expect(onToggleReason).toHaveBeenCalledTimes(1);

    rerender(
      <TaskRow
        task={TASK}
        expanded
        onToggleDone={vi.fn()}
        onToggleReason={vi.fn()}
        today={TODAY}
      />,
    );
    const expanded = screen.getByRole("button", { name: "Why is this important?" });
    expect(expanded).toHaveAttribute("aria-expanded", "true");
    const panel = screen.getByText(TASK.reason ?? "");
    expect(expanded.getAttribute("aria-controls")).toBe(panel.id);
  });

  it("AC3: a done task is named Reopen and says Done in the meta line", () => {
    renderRow({ status: "DONE" });
    expect(screen.getByRole("checkbox", { name: "Reopen: Connect to internet" })).toBeChecked();
    expect(screen.getByText("Done")).toBeInTheDocument();
    expect(screen.getByText("Connect to internet")).toHaveClass("line-through");
  });

  it("AC4: a CRITICAL task says Critical in text", () => {
    renderRow();
    expect(screen.getByText("Critical")).toBeInTheDocument();
    expect(screen.getByText("~15 min")).toBeInTheDocument();
  });

  it("AC5: no reason means no why button", () => {
    renderRow({ reason: null });
    expect(screen.queryByRole("button", { name: "Why is this important?" })).toBeNull();
  });

  it("AC6: no axe violations, open and expanded", async () => {
    const { container } = renderRow({}, { expanded: true, showPhase: true, pending: true });
    await expectNoAxeViolations(container);
  });

  it("overdue shows the word Overdue; today shows Due today", () => {
    const { unmount } = renderRow({ dueDate: "2026-11-01" });
    expect(screen.getByText("Overdue")).toBeInTheDocument();
    unmount();
    renderRow({ dueDate: TODAY });
    expect(screen.getByText("Due today")).toBeInTheDocument();
  });

  it("shows phase, added by you and Saving… when asked", () => {
    renderRow({ source: "USER" }, { showPhase: true, pending: true });
    expect(screen.getByText("First 24 hours")).toBeInTheDocument();
    expect(screen.getByText("added by you")).toBeInTheDocument();
    expect(screen.getByText("Saving…")).toBeInTheDocument();
  });
});
