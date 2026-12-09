import { bayArea } from "./bay-area.js";
import { boston } from "./boston.js";
import { chicago } from "./chicago.js";
import { dallas } from "./dallas.js";
import { losAngeles } from "./los-angeles.js";
import { newYork } from "./new-york.js";
import { phoenix } from "./phoenix.js";
import { seattle } from "./seattle.js";
import type { CityGuide } from "./types.js";

/** Every city guide, by city id. `cities.ts` decides which cities have a page; a missing entry is a build error. */
export const guides: Readonly<Record<string, CityGuide>> = Object.fromEntries(
  [phoenix, newYork, boston, bayArea, losAngeles, chicago, dallas, seattle].map((g) => [g.id, g]),
);
export type * from "./types.js";
