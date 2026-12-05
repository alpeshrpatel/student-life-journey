import { describe, expect, it, vi } from "vitest";
import { drawFrame, FRAMES, frameAt, routePoint } from "./journey-frames.js";

describe("journey frames (image-sequence scrubbing)", () => {
  it("AC1: progress picks a whole frame and clamps at both ends", () => {
    expect(frameAt(0)).toBe(0);
    expect(frameAt(1)).toBe(FRAMES - 1);
    expect(frameAt(-3)).toBe(0);
    expect(frameAt(9)).toBe(FRAMES - 1);
    expect(frameAt(Number.NaN)).toBe(0);
    expect(frameAt(0.5)).toBeGreaterThan(frameAt(0.4));
  });

  it("AC2: the traveller moves left to right along the route", () => {
    const a = routePoint(0, 400, 160);
    const b = routePoint(1, 400, 160);
    expect(b.x).toBeGreaterThan(a.x);
    expect(routePoint(0.5, 400, 160).y).toBeLessThan(a.y);
  });

  it("AC3: every frame draws without throwing, and scrolling back redraws the same picture", () => {
    const calls: string[] = [];
    const ctx = new Proxy(
      {},
      {
        get: (_t, name: string) => () => {
          calls.push(name);
        },
        set: () => true,
      },
    ) as unknown as CanvasRenderingContext2D;
    for (let f = 0; f < FRAMES; f += 1) drawFrame(ctx, 400, 160, f, colors);
    const first = [...calls];
    calls.length = 0;
    drawFrame(ctx, 400, 160, 10, colors);
    const again = [...calls];
    calls.length = 0;
    drawFrame(ctx, 400, 160, 30, colors);
    drawFrame(ctx, 400, 160, 10, colors);
    expect(calls.slice(-again.length)).toEqual(again);
    expect(first.length).toBeGreaterThan(FRAMES);
    vi.restoreAllMocks();
  });
});

const colors = { ground: "white", ink: "black", track: "gray", accent: "teal", urgent: "red" };
