import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { expectNoAxeViolations } from "../test/axe.js";
import { Banner } from "./banner.js";

describe("Banner", () => {
  it("AC4: urgent tone has role status and renders the title", () => {
    render(<Banner tone="urgent" title="Housing not secured" />);
    expect(screen.getByRole("status")).toHaveTextContent("Housing not secured");
  });

  it("info tone has role note", () => {
    render(
      <Banner tone="info" title="Demo data">
        Numbers are examples.
      </Banner>,
    );
    expect(screen.getByRole("note")).toHaveTextContent("Demo data");
  });

  it("callers can raise it to an alert", () => {
    render(<Banner tone="urgent" role="alert" title="Potential risk detected." />);
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <div>
        <Banner tone="info" title="Info" />
        <Banner tone="urgent" title="Urgent" action={<button type="button">Fix</button>} />
      </div>,
    );
    await expectNoAxeViolations(container);
  });

  it("AC5: no alert( or confirm( in apps/web/src", () => {
    const files = import.meta.glob<string>(["../**/*.{ts,tsx}", "!../ui/banner.test.tsx"], {
      query: "?raw",
      import: "default",
      eager: true,
    });
    expect(Object.keys(files).length).toBeGreaterThan(20);
    const pattern = new RegExp(String.raw`\b(alert|confirm)\(`);
    const offenders = Object.entries(files)
      .filter(([, text]) => pattern.test(text))
      .map(([name]) => name);
    expect(offenders).toEqual([]);
  });
});
