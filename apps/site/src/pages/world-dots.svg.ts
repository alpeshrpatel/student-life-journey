// The dotted land of the world map as a file, so Home can draw it as a CSS mask in the token colour
// without carrying 15 KB of path data in its HTML. Built once into dist/world-dots.svg.
import { worldDots } from "../content/world-dots.js";
import { mapBox } from "../lib/map.js";

export function GET(): Response {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${mapBox.x} ${mapBox.y} ${mapBox.width} ${mapBox.height}">` +
    `<path d="${worldDots}" stroke="#000" stroke-width="0.62" stroke-linecap="round"/></svg>`;
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml" } });
}
