import { describe, expect, it } from "vitest";
import { cellCentre, cellOf } from "./cell.js";
import { haversineMeters } from "./distance.js";

describe("haversineMeters", () => {
  it("AC1: Phoenix to Tempe is within 1% of 12,700 m", () => {
    const d = haversineMeters({ lat: 33.4484, lng: -112.074 }, { lat: 33.4255, lng: -111.94 });
    expect(Math.abs(d - 12_700) / 12_700).toBeLessThan(0.01);
  });
  it("is zero for the same point, symmetric, and a whole number", () => {
    const a = { lat: 51.5074, lng: -0.1278 };
    const b = { lat: 48.8566, lng: 2.3522 };
    expect(haversineMeters(a, a)).toBe(0);
    expect(haversineMeters(a, b)).toBe(haversineMeters(b, a));
    expect(Number.isInteger(haversineMeters(a, b))).toBe(true);
    expect(haversineMeters(a, b)).toBeGreaterThan(340_000);
    expect(haversineMeters(a, b)).toBeLessThan(346_000);
  });
});

describe("cells", () => {
  it("rounds each coordinate to two decimals", () => {
    expect(cellOf({ lat: 33.4484, lng: -112.074 })).toBe("33.45,-112.07");
    expect(cellOf({ lat: 33.4449, lng: -112.0749 })).toBe("33.44,-112.07");
  });
  it("two points 300 m apart can share a cell", () => {
    expect(cellOf({ lat: 33.4484, lng: -112.074 })).toBe(cellOf({ lat: 33.4501, lng: -112.0731 }));
  });
  it("normalises negative zero", () => {
    expect(cellOf({ lat: -0.004, lng: -0.004 })).toBe("0.00,0.00");
    expect(cellOf({ lat: 10, lng: -0.004 })).toBe("10.00,0.00");
  });
  it("cellCentre round-trips a cell and rejects junk", () => {
    expect(cellCentre("33.45,-112.07")).toEqual({ lat: 33.45, lng: -112.07 });
    expect(cellOf(cellCentre("33.45,-112.07"))).toBe("33.45,-112.07");
    expect(() => cellCentre("nope")).toThrow(RangeError);
  });
});
