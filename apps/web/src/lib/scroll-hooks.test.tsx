import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Reveal } from "../ui/reveal.js";
import { useScrollSpy } from "./use-scroll-spy.js";

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void;
let observers: { callback: Callback; targets: Element[]; disconnect: () => void }[] = [];

beforeEach(() => {
  observers = [];
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      readonly entry: (typeof observers)[number];
      constructor(callback: Callback) {
        this.entry = { callback, targets: [], disconnect: vi.fn() };
        observers.push(this.entry);
      }
      observe(node: Element) {
        this.entry.targets.push(node);
      }
      disconnect() {
        this.entry.disconnect();
      }
    },
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Reveal (scroll-triggered, plays once)", () => {
  it("AC1: stays hidden until it enters the screen, then shows and stops observing", () => {
    render(<Reveal>hello</Reveal>);
    const box = screen.getByText("hello");
    expect(box).toHaveClass("reveal");
    expect(box).not.toHaveAttribute("data-in");
    act(() => {
      observers[0]?.callback([{ isIntersecting: true, target: box }]);
    });
    expect(box).toHaveAttribute("data-in");
    expect(observers[0]?.disconnect).toHaveBeenCalled();
  });

  it("AC2: without IntersectionObserver the content is shown at once and never hidden", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    render(<Reveal>plain</Reveal>);
    expect(screen.getByText("plain")).not.toHaveClass("reveal");
    expect(screen.getByText("plain")).toHaveAttribute("data-in");
  });
});

function Spy({ ids }: { ids: string[] }) {
  const active = useScrollSpy(ids);
  return (
    <div>
      <p data-testid="active">{active ?? "none"}</p>
      {ids.map((id) => (
        <section key={id} id={id} />
      ))}
    </div>
  );
}

describe("useScrollSpy", () => {
  it("AC3: starts on the first section and follows the one crossing the reading band", () => {
    render(<Spy ids={["a", "b", "c"]} />);
    expect(screen.getByTestId("active")).toHaveTextContent("a");
    const target = document.getElementById("c") as Element;
    act(() => {
      observers[0]?.callback([{ isIntersecting: true, target }]);
    });
    expect(screen.getByTestId("active")).toHaveTextContent("c");
    act(() => {
      observers[0]?.callback([{ isIntersecting: false, target }]);
    });
    expect(screen.getByTestId("active")).toHaveTextContent("c");
  });

  it("AC4: with no sections it reports none", () => {
    render(<Spy ids={[]} />);
    expect(screen.getByTestId("active")).toHaveTextContent("none");
  });
});
