/**
 * The frames of the move, drawn in code: no image files to download. The scroll position picks the
 * frame (image-sequence scrubbing), so scrolling back rewinds the move.
 */
export const FRAMES = 60;

export interface FrameColors {
  ground: string;
  ink: string;
  track: string;
  accent: string;
  urgent: string;
}

/** Scroll progress 0..1 to a whole frame index 0..FRAMES-1. */
export function frameAt(progress: number): number {
  const p = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
  return Math.round(p * (FRAMES - 1));
}

/** Where the traveller is on the route at `t` (0..1): a gentle arc from the left city to the right. */
export function routePoint(t: number, w: number, h: number): { x: number; y: number } {
  const x = w * (0.14 + 0.72 * t);
  const y = h * 0.62 - Math.sin(Math.PI * t) * h * 0.34;
  return { x, y };
}

/** Skyline heights as fractions of the stage, fixed so frames never flicker. */
const LEFT = [0.34, 0.5, 0.28, 0.42, 0.22];
const RIGHT = [0.26, 0.4, 0.58, 0.36, 0.48, 0.3];

function skyline(
  ctx: CanvasRenderingContext2D,
  heights: number[],
  x0: number,
  w: number,
  h: number,
  scale: number,
  fill: string,
  alpha: number,
): void {
  const bw = w * 0.05;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = fill;
  heights.forEach((bh, i) => {
    const height = bh * h * scale;
    ctx.fillRect(x0 + i * (bw + 3), h * 0.78 - height, bw, height);
  });
  ctx.restore();
}

/** Draws one frame. `frame` is 0..FRAMES-1; the last frame shows the arrival. */
export function drawFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frame: number,
  colors: FrameColors,
): void {
  const t = Math.min(1, Math.max(0, frame / (FRAMES - 1)));
  ctx.clearRect(0, 0, w, h);

  // Ground line.
  ctx.fillStyle = colors.track;
  ctx.fillRect(0, h * 0.78, w, 2);

  // The home city sinks away; the new one rises.
  skyline(ctx, LEFT, w * 0.06, w, h, 1 - 0.55 * t, colors.ink, 0.5 - 0.3 * t);
  skyline(ctx, RIGHT, w * 0.7, w, h, 0.45 + 0.55 * t, colors.ink, 0.2 + 0.5 * t);

  // The route: a dashed line that draws up to the traveller.
  const steps = 48;
  ctx.lineWidth = 3;
  ctx.strokeStyle = colors.accent;
  ctx.setLineDash([2, 7]);
  ctx.beginPath();
  for (let i = 0; i <= Math.round(steps * t); i += 1) {
    const p = routePoint(i / steps, w, h);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // The traveller: a diamond, as on the landing page's route.
  const me = routePoint(t, w, h);
  ctx.save();
  ctx.translate(me.x, me.y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = colors.accent;
  ctx.fillRect(-7, -7, 14, 14);
  ctx.restore();

  // The destination pin pops on the last few frames.
  const pop = Math.min(1, Math.max(0, (frame - (FRAMES - 8)) / 7));
  const end = routePoint(1, w, h);
  ctx.save();
  ctx.fillStyle = colors.urgent;
  ctx.beginPath();
  ctx.arc(end.x, end.y, 4 + 7 * pop, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
