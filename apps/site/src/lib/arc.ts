/**
 * A flight arc on the world map: part of a circle bowing up from one pin to another, so a plane
 * can fly it by rotating about the circle's centre (a transform only; no motion path, which the
 * browser would lay out every frame). Imports nothing, so the Node tests can load it directly.
 */
export interface Arc {
  /** SVG path data for the arc. */
  d: string;
  cx: number;
  cy: number;
  r: number;
  /** Start and end angles in degrees, in SVG's y-down sense; the plane turns from a0 to a1. */
  a0: number;
  a1: number;
  /** 1 when the plane flies clockwise on screen, -1 when anticlockwise. */
  turn: 1 | -1;
}

const round = (value: number) => Math.round(value * 100) / 100;

/** The arc from `from` to `to`, bowing upwards by `bow` times the distance between them. */
export function arc(from: { x: number; y: number }, to: { x: number; y: number }, bow = 0.24): Arc {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const chord = Math.hypot(dx, dy);
  // The unit normal that points up the screen (y down).
  let nx = dy / chord;
  let ny = -dx / chord;
  if (ny > 0 || (ny === 0 && nx > 0)) {
    nx = -nx;
    ny = -ny;
  }
  const h = chord * bow;
  const r = (chord * chord) / 4 / h / 2 + h / 2;
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  const cx = mx + nx * (h - r);
  const cy = my + ny * (h - r);
  const deg = (x: number, y: number) => (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
  const a0 = deg(from.x, from.y);
  let delta = deg(to.x, to.y) - a0;
  if (delta > 180) delta -= 360;
  if (delta <= -180) delta += 360;
  const turn = delta > 0 ? 1 : -1;
  return {
    d: `M${round(from.x)} ${round(from.y)}A${round(r)} ${round(r)} 0 0 ${turn > 0 ? 1 : 0} ${round(to.x)} ${round(to.y)}`,
    cx: round(cx),
    cy: round(cy),
    r: round(r),
    a0: round(a0),
    a1: round(a0 + delta),
    turn,
  };
}
