import { type JSX, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { drawFrame, type FrameColors, FRAMES, frameAt } from "./journey-frames.js";

function readColors(node: Element): FrameColors {
  const css = getComputedStyle(node);
  const read = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  return {
    ground: read("--color-ground", "white"),
    ink: read("--color-ink", "black"),
    track: read("--color-track", "gray"),
    accent: read("--color-accent", "teal"),
    urgent: read("--color-urgent", "orangered"),
  };
}

/** The move as a canvas image sequence: scroll the page and the journey advances frame by frame. */
export default function JourneyScrub({
  origin,
  destination,
}: {
  origin: string;
  destination: string;
}): JSX.Element {
  const { t } = useTranslation("dashboard");
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext("2d") ?? null;
    if (node === null || ctx === null) return;
    const colors = readColors(node);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let shown = -1;
    let queued = 0;

    const size = (): { w: number; h: number } => {
      const ratio = window.devicePixelRatio || 1;
      const w = node.clientWidth;
      const h = node.clientHeight;
      if (node.width !== Math.round(w * ratio) || node.height !== Math.round(h * ratio)) {
        node.width = Math.round(w * ratio);
        node.height = Math.round(h * ratio);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        shown = -1;
      }
      return { w, h };
    };

    const render = () => {
      queued = 0;
      const { w, h } = size();
      let frame = FRAMES - 1;
      if (!reduced) {
        const rect = node.getBoundingClientRect();
        const vh = window.innerHeight;
        // 0 when the canvas just enters the bottom of the screen, 1 when it is 80% of the way up.
        frame = frameAt((vh - rect.top) / (vh * 0.8));
      }
      if (frame === shown) return;
      shown = frame;
      drawFrame(ctx, w, h, frame, colors);
    };
    const schedule = () => {
      if (queued === 0) queued = requestAnimationFrame(render);
    };

    render();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (queued !== 0) cancelAnimationFrame(queued);
    };
  }, []);

  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={t("scrub.alt", { origin, destination })}
      className="block h-40 w-full rounded-lg bg-surface"
    />
  );
}
