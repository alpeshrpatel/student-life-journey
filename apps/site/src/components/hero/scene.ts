/**
 * "From pin to porch": the Home hero's 12-second loop as one pure function of time.
 *
 * `seek(t, layout)` returns every part's transform, opacity and clip-path at `t` seconds. Nothing is
 * remembered between calls, so any frame can be drawn on its own: the loop, the still frame for
 * reduced motion, the server render and the frame renders for review all use the same sum.
 *
 * Units: the stage is 100 × 100 em (1em is 1% of its width), so one set of numbers fits any size.
 * Timing: 120 BPM, one beat is 0.5 s, 24 beats. Beat n (1-based) starts at (n - 1) / 2 seconds.
 * Only transform, opacity and clip-path change. This file imports nothing, so Node can test it.
 */

export const LOOP = 12;
export const BEAT = 0.5;
/** Beat 23, the end lockup: the door is open on a photo. Reduced motion shows this frame. */
export const STILL = 11.5;

export type Layout = "desk" | "phone";
type Pt = readonly [number, number];

// ---------- Easing: functions of time, no keyframes ----------
const c01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const win = (t: number, start: number, length: number) => c01((t - start) / length);
const E = 1 - 2 ** -10;
export const expOut = (p: number) => (p >= 1 ? 1 : (1 - 2 ** (-10 * p)) / E);
export const expIn = (p: number) => (p <= 0 ? 0 : (2 ** (10 * p - 10) - 2 ** -10) / E);
export const expInOut = (p: number) => (p < 0.5 ? expIn(2 * p) / 2 : (1 + expOut(2 * p - 1)) / 2);
/** A critically damped spring (no overshoot, so nothing bounces), `x` seconds after release. */
export const spring = (x: number, w = 14) => (x <= 0 ? 0 : 1 - (1 + w * x) * Math.exp(-w * x));
/** A stamp: up to 1 in 60 ms, then back to rest in about 0.4 s. */
const kick = (x: number) => (x <= 0 ? 0 : x < 0.06 ? x / 0.06 : Math.exp(-(x - 0.06) * 9));

// ---------- Shapes for clip-path: polygon(), all sampled the same way so they morph ----------
const N = 36;
/** Points around a closed outline, evenly spaced, starting at the first point. */
function sample(outline: Pt[]): Pt[] {
  const ring = [...outline, outline[0]!];
  const lengths = ring.slice(1).map((p, i) => Math.hypot(p[0] - ring[i]![0], p[1] - ring[i]![1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  const out: Pt[] = [];
  let seg = 0;
  let before = 0;
  for (let k = 0; k < N; k++) {
    const at = (k / N) * total;
    while (seg < lengths.length - 1 && before + lengths[seg]! < at) before += lengths[seg++]!;
    const a = ring[seg]!;
    const b = ring[seg + 1]!;
    const f = lengths[seg] ? (at - before) / lengths[seg]! : 0;
    out.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f)]);
  }
  return out;
}
const arc = (cx: number, cy: number, r: number, from: number, to: number, steps = 24): Pt[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = lerp(from, to, i / steps);
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as Pt;
  });
/** Every outline starts at the bottom middle and runs left, up, right and back down. */
const rect = (x0: number, y0: number, x1: number, y1: number) =>
  sample([
    [(x0 + x1) / 2, y1],
    [x0, y1],
    [x0, y0],
    [x1, y0],
    [x1, y1],
  ]);
const archway = (x0: number, y0: number, x1: number, y1: number) => {
  const r = (x1 - x0) / 2;
  return sample([
    [(x0 + x1) / 2, y1],
    [x0, y1],
    ...arc(x0 + r, y0 + r, r, Math.PI, 2 * Math.PI),
    [x1, y1],
  ]);
};
const pinShape = (cx: number, cy: number, r: number, tip: number) => {
  const b = Math.acos(r / (tip - cy));
  return sample([[cx, tip], ...arc(cx, cy, r, Math.PI / 2 + b, Math.PI * 2.5 - b, 40)]);
};
const circle = (cx: number, cy: number, r: number) =>
  sample(arc(cx, cy, r, Math.PI / 2, Math.PI * 2.5, 40).slice(0, -1));
const dot = (x: number, y: number): Pt[] => Array.from({ length: N }, () => [x, y] as Pt);
const mix = (a: Pt[], b: Pt[], p: number): Pt[] =>
  a.map((q, i) => [lerp(q[0], b[i]![0], p), lerp(q[1], b[i]![1], p)] as Pt);
/** As a polygon() in the element's own box (x0, y0, w, h in em). */
const poly = (pts: Pt[], box: readonly [number, number, number, number]) =>
  `polygon(${pts.map(([x, y]) => `${f1(((x - box[0]) / box[2]) * 100)}% ${f1(((y - box[1]) / box[3]) * 100)}%`).join(",")})`;
const f1 = (n: number) => (Math.round(n * 10) / 10).toString();
const f2 = (n: number) => (Math.round(n * 100) / 100).toString();

// The door group is a 100 × 100 em box over the whole plane; at scale 1 its % are the plane's em.
const GROUP: [number, number, number, number] = [0, 0, 100, 100];
const PIN = pinShape(50, 36, 21, 85); // spans y 15 to 85: tip at (50, 85)
const EYE = circle(50, 36, 8.5);
const FRAME_DOOR = archway(28, 20, 72, 80);
const DOOR = archway(32, 24, 68, 80);
const DOORWAY: [number, number, number, number] = [32, 24, 36, 56];

// ---------- The two compositions ----------
interface Line {
  /** Start point, angle (0 = east, -90 = north) and length, in plane em. */
  x: number;
  y: number;
  a: number;
  len: number;
}
interface Tower {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Which beat of bar 4 it rises on: 0, 1 or 2. */
  beat: 0 | 1 | 2;
  /** +1 shows the east face, -1 the west face (whichever faces the middle of the stage). */
  side: 1 | -1;
}
interface Composition {
  pin: Pt;
  dest: Pt;
  pinHeight: number;
  thick: number;
  ring: number;
  route: [Line, Line, Line];
  streets: [Line, Line, Line];
  extra: { line: Line; from: Line }[];
  blocks: [number, number, number][];
  towers: Tower[];
  /** Photo windows: tower index, size, and where on its face (from the left, bottom above ground). */
  win: { w: number; h: number; u: number; v: number; on: [number, number, number] };
  card: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    head: number;
    rows: number[];
    row: number;
  };
  thumb: { x: number; size: number };
  text: { x: number; size: number };
  check: { x: number; size: number };
  cam: [number, number, number, number][];
}

const ln = (x: number, y: number, a: number, len: number): Line => ({ x, y, a, len });

function city(lines: number[], cell: number, inset: number) {
  const blocks: [number, number, number][] = [];
  for (const y of lines.slice(0, -1))
    for (const x of lines.slice(0, -1)) blocks.push([x + inset, y + inset, cell - 2 * inset]);
  return blocks;
}

const DESK: Composition = (() => {
  const xs = [4, 26, 48, 70, 92];
  const ys = [6, 28, 50, 72, 94];
  const blocks = ys
    .slice(0, -1)
    .flatMap((y) => xs.slice(0, -1).map((x) => [x + 2, y + 2, 18] as [number, number, number]));
  const t = (cx: number, cy: number, h: number, beat: 0 | 1 | 2): Tower => ({
    x: xs[cx]! + 3.5,
    y: ys[cy]! + 3.5,
    w: 15,
    h,
    beat,
    side: cx < 2 ? 1 : -1,
  });
  const route: [Line, Line, Line] = [ln(26, 72, 0, 22), ln(48, 72, -90, 44), ln(48, 28, 0, 22)];
  return {
    pin: [26, 72],
    dest: [70, 28],
    pinHeight: 10,
    thick: 1,
    ring: 5,
    route,
    streets: [ln(4, 72, 0, 88), ln(48, 94, -90, 88), ln(4, 28, 0, 88)],
    extra: [
      { line: ln(4, 6, 0, 88), from: ln(4, 28, 0, 88) },
      { line: ln(4, 50, 0, 88), from: ln(4, 72, 0, 88) },
      { line: ln(4, 94, 0, 88), from: ln(4, 72, 0, 88) },
      { line: ln(4, 94, -90, 88), from: ln(48, 94, -90, 88) },
      { line: ln(26, 94, -90, 88), from: ln(48, 94, -90, 88) },
      { line: ln(70, 94, -90, 88), from: ln(48, 94, -90, 88) },
      { line: ln(92, 94, -90, 88), from: ln(48, 94, -90, 88) },
    ],
    blocks,
    towers: [
      t(0, 3, 30, 2),
      t(1, 3, 40, 2),
      t(2, 3, 34, 2),
      t(3, 3, 16, 0),
      t(0, 2, 22, 1),
      t(2, 2, 26, 1),
      t(3, 2, 30, 1),
      t(1, 1, 20, 0),
      t(3, 1, 24, 0),
    ],
    win: { w: 12, h: 16, u: 1.5, v: 3, on: [0, 1, 2] },
    card: { x0: 18, y0: 27, x1: 82, y1: 73, head: 30, rows: [37, 48.5, 60], row: 10 },
    thumb: { x: 21, size: 9.5 },
    text: { x: 34, size: 2.7 },
    check: { x: 72.5, size: 6 },
    cam: [
      [0, 50, 50, 1],
      [4, 50, 50, 1.06],
      [6, 50, 50, 0.98],
      [6.6, 50, 50, 0.8],
      [8, 48, 52, 0.86],
      [9.8, 38, 62, 1.1],
      [10.4, 50, 50, 1],
      [12, 50, 50, 1],
    ],
  };
})();

const PHONE: Composition = (() => {
  const g = [5, 35, 65, 95];
  const t = (cx: number, cy: number, h: number, beat: 0 | 1 | 2): Tower => ({
    x: g[cx]! + 5,
    y: g[cy]! + 5,
    w: 20,
    h,
    beat,
    side: cx === 0 ? 1 : -1,
  });
  return {
    pin: [35, 80],
    dest: [65, 20],
    pinHeight: 14,
    thick: 1.6,
    ring: 7,
    route: [ln(35, 80, -90, 45), ln(35, 35, 0, 30), ln(65, 35, -90, 15)],
    streets: [ln(35, 95, -90, 90), ln(5, 35, 0, 90), ln(65, 95, -90, 90)],
    extra: [
      { line: ln(5, 5, 0, 90), from: ln(5, 35, 0, 90) },
      { line: ln(5, 65, 0, 90), from: ln(5, 35, 0, 90) },
      { line: ln(5, 95, 0, 90), from: ln(5, 35, 0, 90) },
      { line: ln(5, 95, -90, 90), from: ln(35, 95, -90, 90) },
      { line: ln(95, 95, -90, 90), from: ln(65, 95, -90, 90) },
    ],
    blocks: city(g, 30, 2.5),
    towers: [
      t(0, 2, 34, 2),
      t(1, 2, 46, 2),
      t(2, 2, 38, 2),
      t(0, 1, 24, 1),
      t(2, 1, 28, 1),
      t(1, 0, 20, 0),
      t(2, 0, 16, 0),
    ],
    win: { w: 15, h: 19, u: 2.5, v: 5, on: [0, 1, 2] },
    card: { x0: 5, y0: 21, x1: 95, y1: 79, head: 25, rows: [33, 47, 61], row: 12.5 },
    thumb: { x: 9, size: 12 },
    text: { x: 25, size: 4.6 },
    check: { x: 83, size: 8 },
    cam: [
      [0, 50, 50, 1],
      [4, 50, 52, 1.02],
      [6, 50, 50, 0.96],
      [6.6, 50, 52, 0.74],
      [8, 50, 54, 0.8],
      [9.8, 50, 58, 0.94],
      [10.4, 50, 50, 1],
      [12, 50, 50, 1],
    ],
  };
})();

export const COMPOSITIONS: Record<Layout, Composition> = { desk: DESK, phone: PHONE };

// ---------- Parts: one index per element; the component renders them in this order ----------
export const COUNT = { lines: 10, blocks: 16, towers: 9, windows: 3, rows: 3 } as const;
let next = 0;
const take = (n = 1) => {
  const at = next;
  next += n;
  return at;
};
export const PART = {
  cam: take(),
  plane: take(),
  lines: take(COUNT.lines),
  blocks: take(COUNT.blocks),
  /** Four per tower: the group, front, side and roof. */
  towers: take(COUNT.towers * 4),
  windows: take(COUNT.windows),
  ring: take(),
  head: take(),
  texts: take(COUNT.rows),
  boxes: take(COUNT.rows),
  ticks: take(COUNT.rows),
  group: take(),
  frame: take(),
  doorway: take(),
  leaf: take(),
  knob: take(),
} as const;
export const PARTS = next;
/** Hero text outside the stage, found by `data-k`: four words, the underline, the button, the mark. */
export const TEXT = ["w0", "w1", "w2", "w3", "u", "c", "m"] as const;

export interface Frame {
  transform: string[];
  opacity: number[];
  clip: string[];
  text: string[];
}

const T = (x: number, y: number, z = 0) => `translate3d(${f2(x)}em,${f2(y)}em,${f2(z)}em)`;

/** A line as a 1 × 1 em box: moved to its start, turned, then stretched to its length. */
const lineTf = (l: Line, thick: number, scale = 1) =>
  `${T(l.x, l.y, 0.05)} rotate(${l.a}deg) translateY(${f2(-thick / 2)}em) scale(${f2(Math.max(l.len * scale, 0.001))},${f2(thick)})`;
const lerpLine = (a: Line, b: Line, p: number): Line => ({
  x: lerp(a.x, b.x, p),
  y: lerp(a.y, b.y, p),
  a: b.a,
  len: lerp(a.len, b.len, p),
});
/** Shortens a line to `k` of its length around its middle. */
const shrinkMid = (l: Line, k: number): Line => {
  const r = (l.a * Math.PI) / 180;
  const cut = (l.len * (1 - k)) / 2;
  return { x: l.x + Math.cos(r) * cut, y: l.y + Math.sin(r) * cut, a: l.a, len: l.len * k };
};

/** The camera's focus and zoom at `t`, eased between its keys. */
function camera(c: Composition, t: number) {
  const keys = c.cam;
  let i = 0;
  while (i < keys.length - 2 && t >= keys[i + 1]![0]) i++;
  const a = keys[i]!;
  const b = keys[i + 1]!;
  const p = expInOut(win(t, a[0], b[0] - a[0]));
  return [lerp(a[1], b[1], p), lerp(a[2], b[2], p), lerp(a[3], b[3], p)] as const;
}

/** Everything at `t` seconds (any number; it wraps). Pure: same input, same frame. */
export function seek(time: number, layout: Layout): Frame {
  const t = ((time % LOOP) + LOOP) % LOOP;
  const c = COMPOSITIONS[layout];
  const tf = Array<string>(PARTS).fill("");
  const op = Array<number>(PARTS).fill(1);
  const cp = Array<string>(PARTS).fill("");

  // Camera: one slow push-in on the map, and the plane tilts once (bar 4) and lies flat again (bar 6).
  const [fx, fy, s] = camera(c, t);
  tf[PART.cam] = `translate(50em,50em) scale(${f2(s)}) translate(${f2(-fx)}em,${f2(-fy)}em)`;
  const tiltIn = spring(t - 6, 11);
  const tiltOut = expInOut(win(t, 10, 0.4));
  tf[PART.plane] = `rotateX(${f2(56 * tiltIn * (1 - tiltOut))}deg)`;

  // The city folds away while the card forms (bar 6): towers sink, blocks and streets shrink.
  const fold = expIn(win(t, 10, 0.32));
  const shrink = 1 - expInOut(win(t, 10.05, 0.4));

  // Route (bar 1) draws a segment a beat; it stretches into full streets on beat 9.
  const stretch = expOut(win(t, 4, 0.45));
  c.route.forEach((seg, i) => {
    const draw = expOut(win(t, 0.5 + i * BEAT, 0.42));
    const line = shrinkMid(lerpLine(seg, c.streets[i]!, stretch), shrink);
    const at = PART.lines + i;
    tf[at] = lineTf(line, c.thick, draw);
    op[at] = draw > 0 && shrink > 0 ? 1 : 0;
  });
  // The other streets fan out of the route: east-west on beat 10, north-south on beat 11.
  for (let i = 0; i < COUNT.lines - 3; i++) {
    const at = PART.lines + 3 + i;
    const street = c.extra[i];
    if (!street) {
      op[at] = 0;
      continue;
    }
    const beat = street.line.a === 0 ? 4.5 : 5;
    const p = expOut(win(t, beat + i * 0.04, 0.42));
    tf[at] = lineTf(shrinkMid(lerpLine(street.from, street.line, p), shrink), c.thick * 0.55);
    op[at] = p > 0 && shrink > 0 ? 1 : 0;
  }
  // Blocks fill in on beat 12, nearest the route first.
  for (let i = 0; i < COUNT.blocks; i++) {
    const at = PART.blocks + i;
    const b = c.blocks[i];
    if (!b) {
      op[at] = 0;
      continue;
    }
    const p = spring(t - 5.5 - (i % 4) * 0.05, 16) * shrink;
    tf[at] =
      `${T(b[0] + b[2] / 2, b[1] + b[2] / 2)} scale(${f2(Math.max(b[2] * p, 0.001))}) translate(-50%,-50%)`;
    op[at] = p > 0.001 ? 1 : 0;
  }
  // Towers rise on beats 14, 15 and 16 (bar 4), with the three photo towers last.
  for (let i = 0; i < COUNT.towers; i++) {
    const g = PART.towers + i * 4;
    const tw = c.towers[i];
    if (!tw) {
      op[g] = op[g + 1] = op[g + 2] = op[g + 3] = 0;
      continue;
    }
    const k = spring(t - 6.5 - tw.beat * BEAT - (i % 3) * 0.04, 12) * (1 - fold);
    tf[g] = T(tw.x, tw.y);
    tf[g + 1] = `rotateX(-90deg) scaleY(${f2(Math.max(k, 0.001))})`;
    tf[g + 2] = `rotateY(${tw.side * -90}deg) scaleX(${f2(Math.max(k, 0.001))})`;
    tf[g + 3] = `translateZ(${f2(tw.h * k)}em)`;
    const shown = k > 0.002 ? 1 : 0;
    op[g] = op[g + 1] = op[g + 2] = op[g + 3] = shown;
  }

  // Photo windows: open on beats 17, 18, 19 (bar 5), then fly off into the card's rows (beat 21).
  const { win: w, card, thumb } = c;
  for (let i = 0; i < COUNT.windows; i++) {
    const at = PART.windows + i;
    const tw = c.towers[w.on[i]!]!;
    const open = expOut(win(t, 8 + i * BEAT, 0.4));
    const grow = expInOut(win(t, 9.5, 0.45)) * (1 - expIn(win(t, 10, 0.2)));
    const fly = expInOut(win(t, 10 + i * 0.05, 0.42));
    const gone = expIn(win(t, 11 + i * 0.03, 0.16));
    // On the face: top-left corner, standing up (rotateX -90 turns its height toward the ground).
    const onX = tw.x + w.u - (grow * w.w * 0.08) / 2;
    const onY = tw.y + tw.w + 0.12;
    const onZ = tw.h - w.v + grow * w.h * 0.04;
    const sc = thumb.size / w.w;
    const toX = thumb.x;
    const toY = card.rows[i]! + (card.row - w.h * sc) / 2;
    const scale = lerp(1 + grow * 0.08, sc, fly) * (1 - gone);
    const crop = ((w.h * sc - thumb.size) / 2 / (w.h * sc)) * 100 * fly;
    tf[at] =
      `${T(lerp(onX, toX, fly), lerp(onY, toY, fly), lerp(onZ, 0.3, fly))} rotateX(${f2(-90 * (1 - fly))}deg) scale(${f2(Math.max(scale, 0.001))})`;
    cp[at] =
      `inset(${f1(lerp(100 * (1 - open), crop, fly))}% 0 ${f1(crop)}% 0 round ${f2(0.8 / Math.max(scale, 0.3))}em)`;
    op[at] = open > 0 && gone < 1 ? 1 : 0;
  }

  // Destination ring lands on beat 4 and sinks with the pin on beat 9.
  const ringIn = spring(t - 1.85, 16);
  const ringOut = expIn(win(t, 4, 0.3));
  const ring = ringIn * (1 - ringOut);
  tf[PART.ring] =
    `${T(c.dest[0], c.dest[1], 0.1)} scale(${f2(Math.max(ring * c.ring, 0.001))}) translate(-50%,-50%)`;
  op[PART.ring] = ring > 0.001 ? 1 : 0;

  // The plan card (beats 21 and 22): header and rows wipe in, tasks tick on the off-beats.
  const reveal = (start: number) => expOut(win(t, start, 0.3)) * (1 - expIn(win(t, 11, 0.16)));
  const headIn = reveal(10.1);
  tf[PART.head] = `${T(thumb.x, card.head, 0.3)} translateY(-50%)`;
  cp[PART.head] = `inset(0 ${f1(100 * (1 - headIn))}% 0 0)`;
  op[PART.head] = headIn > 0 ? 1 : 0;
  for (let i = 0; i < COUNT.rows; i++) {
    const textIn = reveal(10.15 + i * 0.06);
    const y = card.rows[i]!;
    tf[PART.texts + i] = `${T(c.text.x, y + card.row / 2, 0.3)} translateY(-50%)`;
    cp[PART.texts + i] = `inset(-20% ${f1(100 * (1 - textIn))}% -20% 0)`;
    op[PART.texts + i] = textIn > 0 ? 1 : 0;
    const box = spring(t - 10.1 - i * 0.06, 16) * (1 - expIn(win(t, 11, 0.16)));
    const half = c.check.size / 2;
    tf[PART.boxes + i] =
      `${T(c.check.x + half, y + card.row / 2, 0.3)} scale(${f2(Math.max(box * c.check.size, 0.001))}) translate(-50%,-50%)`;
    op[PART.boxes + i] = box > 0.001 ? 1 : 0;
    const tick = spring(t - 10.25 - i * 0.25, 18) * (1 - expIn(win(t, 11, 0.16)));
    tf[PART.ticks + i] =
      `${T(c.check.x + half, y + card.row / 2, 0.35)} scale(${f2(Math.max(tick * c.check.size, 0.001))}) translate(-50%,-50%)`;
    op[PART.ticks + i] = tick > 0.001 ? 1 : 0;
  }

  // The pin, the card and the door are one group. Its frame, doorway and leaf change shape.
  const pinScale = c.pinHeight / 70;
  const pinAt = (gs: number, lift: number): Pt => [c.pin[0], c.pin[1] - 35 * gs + lift];
  let gx: number;
  let gy: number;
  let gs: number;
  let frame: Pt[];
  let leaf: Pt[];
  let doorway: Pt[];
  let swing = 0;
  let knob = 0;
  const cardRect = (k: number, grow = 0) => {
    const cy = (card.y0 + card.y1) / 2;
    const h = ((card.y1 - card.y0) / 2) * k + grow;
    return rect(card.x0 - grow, cy - h, card.x1 + grow, cy + h);
  };
  const eyeDot = dot(50, 36);
  if (t < 10) {
    // Beat 1: the pin drops (a short stretch along the fall stands in for motion blur).
    const fall = spring(t, 15);
    const sink = expIn(win(t, 4, 0.3));
    gs = pinScale * (1 - sink);
    const lift = -12 * (1 - fall);
    [gx, gy] = pinAt(gs, lift);
    // The spring's speed (its derivative), 0 at the start and at rest, so the loop seam is smooth.
    const speed = 225 * t * Math.exp(-15 * t);
    const smear = 1 + 0.08 * speed;
    tf[PART.group] =
      `${T(gx - 50, gy - 50, 0.15)} scale(${f2(Math.max(gs / Math.sqrt(smear), 0.0001))},${f2(Math.max(gs * smear, 0.0001))})`;
    frame = PIN;
    leaf = EYE;
    doorway = eyeDot;
  } else {
    const form = expOut(win(t, 10, 0.32));
    const toDoor = expInOut(win(t, 11, 0.26));
    const open = expInOut(win(t, 11.18, 0.3));
    const home = expInOut(win(t, 11.5, 0.5));
    const close = expInOut(win(t, 11.5, 0.24));
    const tail = expInOut(win(t, 11.55, 0.4));
    gs = lerp(1, pinScale, home);
    // The door shrinks back to the pin, up where it starts its drop on beat 1.
    const [px, py] = pinAt(pinScale, -12);
    gx = lerp(50, px, home);
    gy = lerp(50, py, home);
    tf[PART.group] =
      `${T(gx - 50, gy - 50, 0.15)} scale(${f2(Math.max(gs, 0.0001))},${f2(Math.max(gs, 0.0001))})`;
    const cardShape = cardRect(form);
    const cardFrame = cardRect(form, 0.6 * form);
    frame = mix(mix(cardFrame, FRAME_DOOR, toDoor), PIN, tail);
    leaf = mix(mix(cardShape, DOOR, toDoor), EYE, tail);
    doorway = mix(mix(dot(50, 52), DOOR, toDoor), eyeDot, home);
    swing = open * (1 - close);
    knob = toDoor * (1 - tail);
  }
  cp[PART.frame] = poly(frame, GROUP);
  cp[PART.leaf] = poly(leaf, GROUP);
  cp[PART.doorway] = poly(doorway, DOORWAY);
  tf[PART.leaf] = `rotateY(${f2(-74 * swing)}deg)`;
  tf[PART.knob] = `${T(63.5, 54)} scale(${f2(Math.max(knob * 2.6, 0.001))}) translate(-50%,-50%)`;
  op[PART.group] = gs > 0.0002 ? 1 : 0;

  // Hero text: the headline stamps a word a beat (bar 2), "ready." gets its underline on beat 8,
  // and the button and wordmark stamp on beat 23 (the lockup). The words never leave. A word grows
  // from its middle by at most 8%, less than the space beside it, so it never touches its neighbour.
  const text: string[] = [];
  for (let i = 0; i < 4; i++) {
    const k = kick(t - 2 - i * BEAT);
    text.push(`translateY(${f2(-0.15 * k)}em) scale(${f2(1 + 0.08 * k)})`);
  }
  const under = expOut(win(t, 3.5, 0.4)) * (1 - expInOut(win(t, 11.5, 0.45)));
  text.push(`inset(0 ${f1(100 * (1 - under))}% 0 0)`);
  const cta = kick(t - 11);
  text.push(`scale(${f2(1 + 0.06 * cta)})`);
  const mark = kick(t - 11);
  text.push(`translateY(${f2(-0.25 * mark)}em)`);

  return { transform: tf, opacity: op, clip: cp, text };
}

/** Sizes that depend on the composition but never move: set once per layout, not per frame. */
export interface Box {
  left?: number;
  top?: number;
  width?: number;
  height?: number;
  font?: number;
  origin?: string;
}
export function geometry(layout: Layout): (Box | null)[] {
  const c = COMPOSITIONS[layout];
  const g = Array<Box | null>(PARTS).fill(null);
  for (let i = 0; i < COUNT.towers; i++) {
    const at = PART.towers + i * 4;
    const tw = c.towers[i] ?? { w: 1, h: 1, side: 1 };
    g[at] = { width: tw.w, height: tw.w };
    g[at + 1] = { left: 0, top: tw.w - tw.h, width: tw.w, height: tw.h };
    g[at + 2] =
      tw.side > 0
        ? { left: tw.w, top: 0, width: tw.h, height: tw.w, origin: "0 50%" }
        : { left: -tw.h, top: 0, width: tw.h, height: tw.w, origin: "100% 50%" };
    g[at + 3] = { left: 0, top: 0, width: tw.w, height: tw.w };
  }
  for (let i = 0; i < COUNT.windows; i++) g[PART.windows + i] = { width: c.win.w, height: c.win.h };
  g[PART.head] = { font: c.text.size * 0.62 };
  for (let i = 0; i < COUNT.rows; i++) g[PART.texts + i] = { font: c.text.size };
  return g;
}
