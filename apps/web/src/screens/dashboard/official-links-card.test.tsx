import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { expectNoAxeViolations } from "../../test/axe.js";
import { OfficialLinksCard } from "./official-links-card.js";

describe("OfficialLinksCard", () => {
  it("lists official links with a source chip and the emergency number", async () => {
    const { container } = render(<OfficialLinksCard destination="London, UK" />);
    expect(
      screen.getByRole("heading", { name: "Official sites for United Kingdom" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Student visa/ })).toHaveAttribute(
      "href",
      "https://www.gov.uk/student-visa",
    );
    expect(screen.getAllByText(/Official · gov.uk · checked/).length).toBe(2);
    expect(screen.getByText("Emergency number: 999")).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it("says 'not checked yet' for a link nobody has opened, and shows nothing for unknown places", () => {
    const { unmount } = render(<OfficialLinksCard destination="Phoenix, AZ" />);
    expect(screen.getAllByText(/not checked yet/).length).toBe(2);
    unmount();
    const { container } = render(<OfficialLinksCard destination="Reykjavik" />);
    expect(container).toBeEmptyDOMElement();
  });
});
