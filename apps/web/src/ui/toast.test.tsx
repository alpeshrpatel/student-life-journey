import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider, ToastViewport, useToast, type ToastOptions } from "./toast.js";

let api: ReturnType<typeof useToast>;

function Capture() {
  api = useToast();
  return null;
}

function setup() {
  render(
    <ToastProvider>
      <Capture />
      <ToastViewport />
    </ToastProvider>,
  );
}

const show = (options: ToastOptions | string) => act(() => api.show(options));
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const region = () => screen.getByRole("status");

describe("Toast", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("AC1: shows the message in the status region and removes it after 4 s", () => {
    setup();
    show("Done");
    expect(region()).toHaveTextContent("Done");
    advance(3_999);
    expect(region()).toHaveTextContent("Done");
    advance(1);
    expect(region()).toBeEmptyDOMElement();
  });

  it("AC2: a toast with an action stays 8 s; the action fires once and dismisses", () => {
    setup();
    const onClick = vi.fn();
    show({ message: "Task done", action: { label: "Undo", onClick } });
    advance(7_000);
    expect(region()).toHaveTextContent("Task done");
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(region()).toBeEmptyDOMElement();
  });

  it("AC2: an ignored action toast leaves after 8 s", () => {
    setup();
    show({ message: "Saved", action: { label: "Undo", onClick: vi.fn() } });
    advance(8_000);
    expect(region()).toBeEmptyDOMElement();
  });

  it("AC3: a second show replaces the first and restarts the timer", () => {
    setup();
    show("First");
    advance(3_000);
    show("Second");
    expect(region()).not.toHaveTextContent("First");
    expect(region()).toHaveTextContent("Second");
    advance(3_000);
    expect(region()).toHaveTextContent("Second");
    advance(1_000);
    expect(region()).toBeEmptyDOMElement();
  });

  it("hover pauses the timer", () => {
    setup();
    show("Hold on");
    advance(2_000);
    fireEvent.mouseEnter(region().firstElementChild!);
    advance(10_000);
    expect(region()).toHaveTextContent("Hold on");
    fireEvent.mouseLeave(region().firstElementChild!);
    advance(2_000);
    expect(region()).toBeEmptyDOMElement();
  });

  it("Escape dismisses", () => {
    setup();
    show({ message: "Saved", action: { label: "Undo", onClick: vi.fn() } });
    const button = screen.getByRole("button", { name: "Undo" });
    button.focus();
    fireEvent.keyDown(button, { key: "Escape" });
    expect(region()).toBeEmptyDOMElement();
  });
});
