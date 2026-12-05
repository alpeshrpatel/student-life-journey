import type { GeoPointLike } from "./distance.js";

const two = (n: number): string => {
  const s = n.toFixed(2);
  // A tiny negative number rounds to "-0.00": that is the same cell as "0.00".
  return s === "-0.00" ? "0.00" : s;
};

/** The 0.01° grid cell of a point, for example `"33.45,-112.07"`. Nearby users share a cell. */
export function cellOf(p: GeoPointLike): string {
  return `${two(p.lat)},${two(p.lng)}`;
}

/** The point a cell name stands for. */
export function cellCentre(cell: string): GeoPointLike {
  const [lat, lng] = cell.split(",").map(Number);
  if (lat === undefined || lng === undefined || Number.isNaN(lat) || Number.isNaN(lng)) {
    throw new RangeError(`not a cell: ${cell}`);
  }
  return { lat, lng };
}
