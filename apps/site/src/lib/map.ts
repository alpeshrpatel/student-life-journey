import { worldGrid } from "../content/world-dots.js";

/** Where a place sits on the world map's grid: one unit per grid step, x from 180° W. */
export function toGrid(lat: number, lon: number): { x: number; y: number } {
  const round = (value: number) => Math.round(value * 100) / 100;
  return {
    x: round((lon + 180) / worldGrid.step - 0.5),
    y: round((worldGrid.north - lat) / worldGrid.step),
  };
}

/** The map's view box: the grid with one unit of margin. */
export const mapBox = { x: -1, y: -1, width: worldGrid.width + 2, height: worldGrid.height + 1 };

/**
 * The zoom that frames a set of places: a scale and the shift that centres them, at most 3.5×.
 * Used as CSS custom properties on the map (`--s`, `--tx`, `--ty`).
 */
export function frame(points: readonly { x: number; y: number }[]) {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const pad = 7;
  const width = Math.max(Math.max(...xs) - Math.min(...xs) + pad * 2, 34);
  const height = Math.max(Math.max(...ys) - Math.min(...ys) + pad * 2, 16);
  const scale = Math.min(mapBox.width / width, mapBox.height / height, 3.5);
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
  const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  const round = (value: number) => Math.round(value * 100) / 100;
  return {
    s: round(scale),
    tx: round(mapBox.x + mapBox.width / 2 - cx * scale),
    ty: round(mapBox.y + mapBox.height / 2 - cy * scale),
  };
}
