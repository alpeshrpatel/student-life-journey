import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LoadMore } from "./load-more.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("LoadMore (infinite scroll)", () => {
  it("AC1: reaching the end of the list asks for more", () => {
    let callback: (entries: { isIntersecting: boolean }[]) => void = () => undefined;
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(cb: typeof callback) {
          callback = cb;
        }
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );
    const onMore = vi.fn();
    render(<LoadMore label="Show more" onMore={onMore} />);
    act(() => {
      callback([{ isIntersecting: false }]);
    });
    expect(onMore).not.toHaveBeenCalled();
    act(() => {
      callback([{ isIntersecting: true }]);
    });
    expect(onMore).toHaveBeenCalledTimes(1);
  });

  it("AC2: the button works without any observer, for keyboards and older browsers", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const onMore = vi.fn();
    render(<LoadMore label="Show more" onMore={onMore} />);
    await userEvent.click(screen.getByRole("button", { name: "Show more" }));
    expect(onMore).toHaveBeenCalledTimes(1);
  });
});
