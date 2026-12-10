/**
 * Splits the dotted world map by continent, so /destinations can light up, and zoom to, the
 * continent under the pointer. Imports nothing, so the Node tests can load it directly.
 *
 * shortcut: continents are cut by hand-drawn latitude and longitude lines, not country borders.
 * A few coastal dots may land on a neighbour (Sinai, the Bosphorus); nobody can tell at 2.5° a dot.
 * Upgrade to Natural Earth's country table in scripts/make-world-dots.mjs if the map ever needs
 * borders that are exact.
 */

export const CONTINENT_IDS = [
  "north-america",
  "south-america",
  "europe",
  "africa",
  "asia",
  "oceania",
] as const;

export type ContinentId = (typeof CONTINENT_IDS)[number];

/** The continent a point on land belongs to, by coarse regions. */
export function continentOf(lat: number, lon: number): ContinentId {
  // Pacific islands east of the date line, and Chukotka, which wraps round to the west.
  if (lon < -140 && lat < 0) return "oceania";
  if (lon < -168 && lat > 55) return "asia";

  // Greenland is North American; Iceland is European.
  if (lon < -10 && lat > 59 && !(lat < 67 && lon > -25)) return "north-america";

  if (lon < -25) {
    // Central America and the Caribbean belong to the north.
    return lat > 13 || (lat > 7 && lon < -77) ? "north-america" : "south-america";
  }

  if ((lat < -9 && lon > 110) || (lat < 0 && lon > 129)) return "oceania";

  // Europe: north of the Mediterranean, west of the Bosphorus, the Caucasus and the Urals.
  const northAfricaCoast = lat < 37.5 && lon > -2 && lon < 11.5;
  const turkey = lat < 42.5 && lon >= 26;
  if (lat >= 36 && lon < 40 && !northAfricaCoast && !turkey) return "europe";
  if ((lat >= 42.5 && lon < 50) || (lat >= 46 && lon < 60)) return "europe";
  // Crete and Cyprus, and Malta south of Sicily.
  if (lat >= 34.5 && lat < 35.8 && lon > 19 && lon < 34.5) return "europe";
  if (lat >= 35.7 && lat < 36.3 && lon > 14 && lon < 14.8) return "europe";

  if (lon < 52 && lat < 37.5) {
    // The Levant and Arabia are Asian; the Red Sea is the line between them and Africa.
    if (lat >= 28 && lon > 34.5) return "asia";
    const redSea = 34.5 + (28 - lat) * (8.8 / 15.5);
    if (lat > 12.5 && lon > redSea) return "asia";
    return "africa";
  }

  // The islands of the western Indian Ocean (Mauritius, Réunion, Seychelles) belong to Africa.
  if (lat < 0 && lon >= 52 && lon < 95) return "africa";

  return "asia";
}

/** A grid step's dots as `[col, row]` pairs, read back from the generated SVG path. */
export function readDots(path: string): [number, number][] {
  const dots: [number, number][] = [];
  let col = 0;
  for (const [, command, a, b] of path.matchAll(/([Mm])(-?\d+) (-?\d+)h0/g)) {
    if (command === "M") col = Number(a);
    else col += Number(a);
    dots.push([col, command === "M" ? Number(b) : (dots.at(-1)?.[1] ?? 0)]);
  }
  return dots;
}

/** One SVG path per continent, in the same grid units and format as the whole map's path. */
export function dotsByContinent(
  path: string,
  grid: { step: number; north: number },
): Record<ContinentId, string> {
  const rows = Object.fromEntries(
    CONTINENT_IDS.map((id) => [id, new Map<number, number[]>()]),
  ) as Record<ContinentId, Map<number, number[]>>;
  for (const [col, row] of readDots(path)) {
    const lat = grid.north - row * grid.step;
    const lon = -180 + col * grid.step + grid.step / 2;
    const byRow = rows[continentOf(lat, lon)];
    byRow.set(row, [...(byRow.get(row) ?? []), col]);
  }
  return Object.fromEntries(
    CONTINENT_IDS.map((id) => [
      id,
      [...rows[id]]
        .map(([row, cols]) =>
          cols
            .map((col, i) => (i === 0 ? `M${col} ${row}h0` : `m${col - (cols[i - 1] ?? 0)} 0h0`))
            .join(""),
        )
        .join(""),
    ]),
  ) as Record<ContinentId, string>;
}
