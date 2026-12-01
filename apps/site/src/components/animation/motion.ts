/**
 * Builds the opening animation's geometry and its CSS keyframes at build time. The page ships no
 * script (ANIMATION.md), so the flight, the spring and the replay are all precomputed here and
 * written out as plain `@keyframes`.
 *
 * Story (written in 6 s, played at SPEED = 1.25 so 7.5 s, then held, rewound and looped; see LOOP):
 *   0.0–1.5  takeoff: the chevron tilts up out of the destination bar and climbs.
 *   1.5–3.0  flight and descent: the contrail draws, then drops three anchor points.
 *   3.0–4.5  touchdown: the chevron springs into the roof of the mark; three cards unfold.
 *   4.5–6.0  lockup: wordmark, subheadline and button reveal.
 *
 * The un-animated styles are the final lockup, so reduced motion (which switches every animation
 * off in site.css) shows the finished picture straight away.
 */

interface Point {
  x: number;
  y: number;
}

export interface Layout {
  name: "wide" | "narrow";
  width: number;
  height: number;
  horizon: { y: number; x1: number; x2: number };
  bar: { x: number; y: number; w: number; h: number; text: Point; size: number };
  /** The chevron's start (inside the bar) and its scale in flight. */
  plane: Point & { scale: number };
  /** Flight path: one `M` then cubic `C` segments only. */
  flight: string;
  /** Where the chevron settles as the roof of the mark, and its scale there. */
  roof: Point & { scale: number };
  walls: string;
  wordmark: { x: number; baseline: number; size: number };
  cards: { x: number; y: number; w: number; h: number; anchor: Point; tick: Point }[];
  cardDetail: boolean;
  icon: { x: number; y: number; scale: number };
  /** Lockup text block (HTML), in stage units. */
  copy: { x: number; y: number; w: number };
}

// ---------------------------------------------------------------------------------------------
// Geometry helpers

function parseFlight(d: string): Point[][] {
  const nums = d
    .replace(/[MC]/g, " ")
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  const start = { x: nums[0]!, y: nums[1]! };
  const segments: Point[][] = [];
  let from = start;
  for (let i = 2; i + 5 < nums.length; i += 6) {
    const c1 = { x: nums[i]!, y: nums[i + 1]! };
    const c2 = { x: nums[i + 2]!, y: nums[i + 3]! };
    const to = { x: nums[i + 4]!, y: nums[i + 5]! };
    segments.push([from, c1, c2, to]);
    from = to;
  }
  return segments;
}

function bezier([a, b, c, d]: Point[], t: number): Point {
  const u = 1 - t;
  const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return {
    x: k[0]! * a!.x + k[1]! * b!.x + k[2]! * c!.x + k[3]! * d!.x,
    y: k[0]! * a!.y + k[1]! * b!.y + k[2]! * c!.y + k[3]! * d!.y,
  };
}

/** Dense samples along the path with cumulative length, for arc-length lookups. */
function samplePath(d: string) {
  const points: Point[] = [];
  for (const segment of parseFlight(d)) {
    for (let i = points.length ? 1 : 0; i <= 200; i += 1) points.push(bezier(segment, i / 200));
  }
  const lengths = [0];
  for (let i = 1; i < points.length; i += 1) {
    const p = points[i]!;
    const q = points[i - 1]!;
    lengths.push(lengths[i - 1]! + Math.hypot(p.x - q.x, p.y - q.y));
  }
  const total = lengths[lengths.length - 1]!;
  const at = (fraction: number) => {
    const target = Math.min(Math.max(fraction, 0), 1) * total;
    let i = lengths.findIndex((length) => length >= target);
    if (i <= 0) i = 1;
    const p = points[i]!;
    const q = points[i - 1]!;
    const span = lengths[i]! - lengths[i - 1]! || 1;
    const k = (target - lengths[i - 1]!) / span;
    return {
      x: q.x + (p.x - q.x) * k,
      y: q.y + (p.y - q.y) * k,
      angle: (Math.atan2(p.y - q.y, p.x - q.x) * 180) / Math.PI,
    };
  };
  /** Fraction where the path last crosses x (the low return leg). */
  const lastCrossing = (x: number) => {
    for (let i = points.length - 1; i > 0; i -= 1) {
      const p = points[i]!;
      const q = points[i - 1]!;
      if ((p.x - x) * (q.x - x) <= 0) return lengths[i]! / total;
    }
    return 1;
  };
  return { at, lastCrossing, total };
}

// ---------------------------------------------------------------------------------------------
// Easing

/** cubic-bezier(x1, y1, x2, y2) as a function, solved numerically. */
function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const axis = (a: number, b: number, t: number) =>
    3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return (x: number) => {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 40; i += 1) {
      const mid = (lo + hi) / 2;
      if (axis(x1, x2, mid) < x) lo = mid;
      else hi = mid;
    }
    return axis(y1, y2, (lo + hi) / 2);
  };
}

/** Flight speed: eases into the climb, cruises, and brakes into the touchdown. */
const flightEase = cubicBezier(0.45, 0, 0.3, 1);

/**
 * A critically-near spring (damping ratio 0.75): settles in ~0.8 s with a ~2.8 % overshoot, inside
 * the brief's 2–4 %.
 */
function spring(t: number) {
  const zeta = 0.75;
  const omega = 11;
  const damped = omega * Math.sqrt(1 - zeta * zeta);
  const decay = Math.exp(-zeta * omega * t);
  return 1 - decay * (Math.cos(damped * t) + ((zeta * omega) / damped) * Math.sin(damped * t));
}

// ---------------------------------------------------------------------------------------------
// Timing (seconds)

export const T = {
  total: 6,
  tilt: [0.25, 0.7],
  flight: [0.7, 3.0],
  morph: [3.0, 3.8],
} as const;

const r = (n: number) => Math.round(n * 10) / 10;
const pct = (seconds: number, duration: number) => `${r((seconds / duration) * 100)}%`;

// ---------------------------------------------------------------------------------------------
// Layouts: 1072 × 432 from 560 px up, 350 × 320 below.

export const LAYOUTS: Layout[] = [
  {
    name: "wide",
    width: 1072,
    height: 432,
    horizon: { y: 248, x1: 48, x2: 1024 },
    bar: { x: 64, y: 40, w: 400, h: 56, text: { x: 132, y: 74 }, size: 17 },
    plane: { x: 100, y: 68, scale: 1.4 },
    flight:
      "M100 68 C150 46 230 16 380 14 C700 10 992 22 1004 128 C1012 192 950 176 850 176 C600 176 300 238 170 246",
    roof: { x: 100, y: 190, scale: 1.9 },
    walls: "M78 216V248M122 216V248M93 248V231H107V248",
    wordmark: { x: 148, baseline: 248, size: 84 },
    cards: [584, 728, 872].map((x) => ({
      x,
      y: 120,
      w: 128,
      h: 128,
      anchor: { x: x + 64, y: 248 },
      tick: { x: x + 64, y: 0 },
    })),
    cardDetail: true,
    icon: { x: 16, y: 16, scale: 1.5 },
    copy: { x: 76, y: 266, w: 470 },
  },
  {
    name: "narrow",
    width: 350,
    height: 320,
    horizon: { y: 168, x1: 16, x2: 334 },
    bar: { x: 16, y: 16, w: 318, h: 44, text: { x: 62, y: 43 }, size: 14 },
    plane: { x: 40, y: 38, scale: 0.9 },
    flight:
      "M40 38 C78 22 130 4 210 6 C300 8 344 60 322 104 C306 134 270 124 200 124 C110 124 72 132 56 164",
    roof: { x: 40, y: 124, scale: 1.35 },
    walls: "M25 142V168M55 142V168M35 168V158H45V168",
    wordmark: { x: 72, baseline: 168, size: 56 },
    cards: [16, 126, 236].map((x) => ({
      x,
      y: 16,
      w: 98,
      h: 76,
      anchor: { x: x + 49, y: 92 },
      tick: { x: x + 49, y: 0 },
    })),
    cardDetail: false,
    icon: { x: 12, y: 12, scale: 1 },
    copy: { x: 24, y: 182, w: 302 },
  },
];

/** The chevron, pointing along +x, centred on its own origin. Pointing up, it is the roof. */
/**
 * The paper plane, nose along +x, centred on its own origin: a near wing and a far wing that share
 * the nose. In flight the far wing is foreshortened (scaleY .55), which reads as a folded plane in
 * perspective; on landing it opens to full size and the two wings make a symmetric roof peak.
 */
export const WINGS = { near: "M18 0-14-13-10 0Z", far: "M18 0-10 0-14 13Z" };

export const CARDS = [
  {
    key: "house",
    title: "House",
    detail: ["Housing &", "Rentals"],
    icon: "M4 11 12 4l8 7M6 9.5V20h12V9.5M10 20v-6h4v6",
  },
  {
    key: "hospital",
    title: "Hospital",
    detail: ["Healthcare &", "Insurance"],
    icon: "M5 20V5h14v15M3 20h18M12 8.5v7M8.5 12h7",
  },
  {
    key: "groceries",
    title: "Groceries",
    detail: ["Daily Essentials", "& Banking"],
    icon: "M5 8h14l-1.4 12H6.4L5 8ZM9 8V7a3 3 0 0 1 6 0v1M9 12.5h6",
  },
] as const;

// ---------------------------------------------------------------------------------------------
// Keyframes

interface Track {
  name: string;
  selector: string;
  /**
   * Where the element goes at the end of each loop before it starts again: its first frame by
   * default, or "hold" for elements that already end hidden (they stay as they are).
   */
  rewind?: string;
  frames: string;
  duration: number;
  delay: number;
  easing?: string;
}

const EASE = "cubic-bezier(.22,1,.36,1)";

/** End of each loop: the roof shrinks back into its own peak, then the plane reappears in the bar. */
function planeRewind(layout: Layout, path: ReturnType<typeof samplePath>) {
  const roofAngle = path.at(1).angle > 0 ? 270 : -90;
  return `transform:translate(${layout.roof.x}px,${layout.roof.y}px) rotate(${roofAngle}deg) scale(0)`;
}

function planeFrames(layout: Layout, path: ReturnType<typeof samplePath>) {
  const end = T.morph[1];
  const pose = (x: number, y: number, angle: number, scale: number) =>
    `transform:translate(${Math.round(x)}px,${Math.round(y)}px) rotate(${Math.round(angle)}deg) scale(${Math.round(scale * 100) / 100})`;
  const start = path.at(0);
  const s = layout.plane.scale;
  const frames: string[] = [];
  // Scale in from its own anchor, then tilt up onto the climb heading.
  frames.push(`0%{${pose(layout.plane.x, layout.plane.y, 0, 0)}}`);
  frames.push(`${pct(0.25, end)}{${pose(layout.plane.x, layout.plane.y, 0, s)}}`);
  frames.push(`${pct(T.tilt[1], end)}{${pose(start.x, start.y, start.angle, s)}}`);
  // Flight: dense samples along the arc, eased by distance.
  const steps = 14;
  for (let i = 1; i <= steps; i += 1) {
    const u = i / steps;
    const p = path.at(flightEase(u));
    frames.push(
      `${pct(T.flight[0] + u * (T.flight[1] - T.flight[0]), end)}{${pose(p.x, p.y, p.angle, s)}}`,
    );
  }
  // Touchdown → roof: the chevron turns to point up and grows into the mark on a spring.
  const land = path.at(1);
  const landAngle = land.angle;
  const roofAngle = landAngle > 0 ? 270 : -90; // the shorter turn to "up"
  const morphSteps = 6;
  for (let i = 1; i <= morphSteps; i += 1) {
    const u = i / morphSteps;
    const k = i === morphSteps ? 1 : spring(u * (T.morph[1] - T.morph[0]));
    frames.push(
      `${pct(T.morph[0] + u * (T.morph[1] - T.morph[0]), end)}{${pose(
        land.x + (layout.roof.x - land.x) * k,
        land.y + (layout.roof.y - land.y) * k,
        landAngle + (roofAngle - landAngle) * k,
        s + (layout.roof.scale - s) * k,
      )}}`,
    );
  }
  return frames.join("");
}

/** Time (s) at which the plane reaches a path fraction, inverting the flight easing. */
function timeAtFraction(fraction: number) {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    if (flightEase(mid) < fraction) lo = mid;
    else hi = mid;
  }
  return T.flight[0] + lo * (T.flight[1] - T.flight[0]);
}

export function buildLayout(layout: Layout) {
  const path = samplePath(layout.flight);
  const cards = layout.cards.map((card) => {
    const fraction = path.lastCrossing(card.anchor.x);
    const p = path.at(fraction);
    return { ...card, tick: { x: card.anchor.x, y: r(p.y) }, passAt: timeAtFraction(fraction) };
  });
  const tracks: Track[] = [
    {
      name: `${layout.name}-plane`,
      selector: `.landed--${layout.name} .landed__plane`,
      frames: planeFrames(layout, path),
      rewind: planeRewind(layout, path),
      duration: T.morph[1],
      delay: 0,
      easing: "linear",
    },
  ];
  cards.forEach((card, i) => {
    const sel = `.landed--${layout.name} .landed__card-${i}`;
    // The contrail drops a line to the ground as the plane passes over each card's anchor…
    tracks.push({
      name: `tick`,
      selector: `${sel} .landed__tick`,
      frames: "",
      duration: 1.3,
      delay: card.passAt,
      rewind: "hold",
    });
    tracks.push({
      name: "anchor",
      selector: `${sel} .landed__anchor`,
      frames: "",
      duration: 0.5,
      delay: card.passAt + 0.25,
    });
    // …and each card unfolds from its anchor on touchdown.
    tracks.push({
      name: "unfold",
      selector: `.landed__card-${i} .landed__card`,
      frames: "",
      duration: 0.9,
      delay: 3.05 + i * 0.18,
    });
    tracks.push({
      name: "draw",
      selector: `.landed__card-${i} .landed__icon`,
      frames: "",
      duration: 0.9,
      delay: 3.35 + i * 0.18,
    });
  });
  return { ...layout, cards, tracks };
}

/** Keyframes shared by both layouts. Every entrance is a draw, a mask reveal or a scale. */
const SHARED: Record<string, string> = {
  // Lines draw on (pathLength="1").
  draw: "from{stroke-dashoffset:1}to{stroke-dashoffset:0}",
  // Ticks draw down from the contrail, hold, then retract into the anchor.
  tick: "0%{stroke-dashoffset:1}25%{stroke-dashoffset:0}70%{stroke-dashoffset:0}100%{stroke-dashoffset:-1}",
  // The contrail draws behind the plane (same speed curve as the flight), then retracts.
  trail:
    "0%{stroke-dashoffset:1;animation-timing-function:cubic-bezier(.45,0,.3,1)}69.7%{stroke-dashoffset:0}74%{stroke-dashoffset:0}100%{stroke-dashoffset:-1}",
  open: "0%{transform:scaleY(.5)}79%{transform:scaleY(.5)}to{transform:none}",
  anchor: "from{transform:scale(0)}to{transform:scale(1)}",
  // Mask reveal from the anchor at the card's foot, with a small rise.
  unfold:
    "from{clip-path:inset(100% 0 0 0);transform:scale(.94)}to{clip-path:inset(0);transform:scale(1)}",
  // The destination bar: unmasks left to right, then clears from the left as the plane leaves it.
  bar: "0%{clip-path:inset(0 100% 0 0)}30%{clip-path:inset(0 0 0 0)}62%{clip-path:inset(0 0 0 0)}100%{clip-path:inset(0 0 0 100%)}",
  reveal: "from{clip-path:inset(-10% 100% -10% 0)}to{clip-path:inset(-10% 0 -10% 0)}",
  rise: "from{clip-path:inset(0 0 100% 0);transform:translateY(8px)}to{clip-path:inset(0 0 0 0);transform:none}",
  press:
    "from{clip-path:inset(0 100% 0 0 round 6px);transform:translateX(-12px)}to{clip-path:inset(0 0 0 0 round 6px);transform:none}",
};

const COMMON_TRACKS: Track[] = [
  // The far wing opens from its folded, foreshortened flight shape into the other half of the roof.
  { name: "open", selector: ".landed__wing-far", frames: "", duration: 3.8, delay: 0 },
  { name: "draw", selector: ".landed__horizon", frames: "", duration: 1.2, delay: 0.1 },
  {
    name: "trail",
    selector: ".landed__contrail",
    frames: "",
    duration: 3.3,
    delay: 0.7,
    rewind: "hold",
  },
  { name: "bar", selector: ".landed__bar", frames: "", duration: 1.6, delay: 0, rewind: "hold" },
  { name: "draw", selector: ".landed__walls", frames: "", duration: 0.8, delay: 3.15 },
  { name: "reveal", selector: ".landed__wordmark", frames: "", duration: 0.9, delay: 4.5 },
  { name: "rise", selector: ".landed__sub", frames: "", duration: 0.8, delay: 4.85 },
  { name: "press", selector: ".landed__cta", frames: "", duration: 0.8, delay: 5.2 },
];

/**
 * Plays the whole timeline faster or slower without touching the keyframes: above 1 is slower.
 * 1.25 plays the 6 s story in 7.5 s, a calmer pace (the loop has a Pause control).
 */
export const SPEED = 1.25;

/**
 * One loop, in story seconds (before SPEED): the 6 s story, a hold on the lockup, a 1 s rewind
 * where everything retracts the way it came in. 10 s × 1.25 = 12.5 s per loop.
 * Looping content needs a visible pause control (WCAG 2.2.2): the Pause button.
 */
export const LOOP = { rewind: 9, length: 10 } as const;

interface Frame {
  at: number;
  body: string;
}

function parseFrames(frames: string): Frame[] {
  return [...frames.matchAll(/(from|to|[\d.]+%)\{([^}]*)\}/g)].map((match) => ({
    at: match[1] === "from" ? 0 : match[1] === "to" ? 1 : Number.parseFloat(match[1]!) / 100,
    body: match[2]!,
  }));
}

/** Places one track's keyframes on the shared loop, so every animation repeats in step. */
function onLoop(track: Track, frames: Frame[]): string {
  const first = frames[0]!.body;
  const last = frames[frames.length - 1]!.body;
  const at = (seconds: number) => `${Number(((seconds / LOOP.length) * 100).toFixed(1))}%`;
  const out: string[] = [];
  if (track.delay > 0) out.push(`0%{${first}}`);
  for (const frame of frames)
    out.push(`${at(track.delay + frame.at * track.duration)}{${frame.body}}`);
  const rewind = track.rewind === "hold" ? last : (track.rewind ?? first);
  // The loop's wrap from 100% back to 0% is instant, so the jump to the first frame never shows.
  out.push(`${at(LOOP.rewind)}{${last}}`, `100%{${rewind}}`);
  return out.join("");
}

/**
 * All the motion CSS. Tracks with identical keyframes (the same card in both layouts, say) share
 * one rule. Replay is handled in the component (it switches animations off while pressed).
 */
export function motionCss(layouts: ReturnType<typeof buildLayout>[]) {
  const tracks = [...COMMON_TRACKS, ...layouts.flatMap((layout) => layout.tracks)];
  const loop = Number((LOOP.length * SPEED).toFixed(2));
  const groups = new Map<string, string[]>();
  for (const track of tracks) {
    const frames = onLoop(track, parseFrames(track.frames || SHARED[track.name]!));
    const key = `${frames}|${track.easing ?? EASE}`;
    groups.set(key, [...(groups.get(key) ?? []), track.selector]);
  }
  return [...groups]
    .map(([key, selectors], i) => {
      const [frames, easing] = key.split("|");
      return `@keyframes l${i}{${frames}}${[...new Set(selectors)].join(",")}{animation:l${i} ${loop}s ${easing} infinite both}`;
    })
    .join("");
}
