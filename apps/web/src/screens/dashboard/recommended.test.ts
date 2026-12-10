import { describe, expect, it } from "vitest";
import type { MoveRoute } from "../guides/move-route.js";
import { recommendations } from "./recommended.js";

const t = (key: string) => key;
const toronto: MoveRoute = {
  origin: "Delhi, India",
  destination: "Toronto, Canada",
  country: "CA",
  originCode: "IN",
  scope: "INTERNATIONAL",
  purpose: "STUDY",
};
const ids = (input: Parameters<typeof recommendations>[0]) =>
  recommendations(input).map((r) => r.id);

describe("recommendations", () => {
  it("puts the visa first for an international move before arrival, then housing", () => {
    expect(
      ids({
        route: toronto,
        housingStatus: "SEARCHING",
        daysUntilArrival: 40,
        openDocuments: 3,
        t,
      }),
    ).toEqual(["visa", "housing", "documents", "rule"]);
  });

  it("skips the visa for a domestic move and after landing", () => {
    const domestic: MoveRoute = { ...toronto, scope: "DOMESTIC", originCode: "CA" };
    expect(
      ids({ route: domestic, housingStatus: "SECURED", daysUntilArrival: 40, openDocuments: 0, t }),
    ).not.toContain("visa");
    expect(
      ids({ route: toronto, housingStatus: "SECURED", daysUntilArrival: -3, openDocuments: 0, t }),
    ).not.toContain("visa");
  });

  it("sends a searching mover to the housing sites and adds places in the last two weeks", () => {
    const list = recommendations({
      route: { ...toronto, country: null, scope: "UNKNOWN" },
      housingStatus: "SEARCHING",
      daysUntilArrival: 10,
      openDocuments: 0,
      t,
    });
    expect(list.find((r) => r.id === "housing")?.to).toBe("/housing#sites");
    expect(list.map((r) => r.id)).toEqual(["visa", "housing", "places", "plan"]);
  });

  it("never returns more than four", () => {
    expect(
      ids({ route: toronto, housingStatus: "SEARCHING", daysUntilArrival: 5, openDocuments: 2, t }),
    ).toHaveLength(4);
  });
});
