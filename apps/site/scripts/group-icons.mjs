/** One-off: copies the path data of lucide icons (ISC licence) from the app's dependency. */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

const require = createRequire(new URL("../../web/package.json", import.meta.url));
const dir = dirname(require.resolve("lucide-react"));
const names = {
  admissions: "graduation-cap",
  visa: "file-text",
  renting: "building-2",
  walkthroughs: "compass",
  maps: "map",
  "things-to-do": "backpack",
  communities: "users",
  flights: "plane",
  "getting-around": "bus",
  money: "banknote",
  furnishing: "sofa",
  jobs: "briefcase",
};
const out = {};
for (const [group, file] of Object.entries(names)) {
  let path = join(dir, `../esm/icons/${file}.mjs`);
  // Renamed icons keep a file under the old name that only re-exports the new one.
  const moved = /export \{ default \} from '\.\/([\w-]+)\.mjs'/.exec(readFileSync(path, "utf8"));
  if (moved) path = join(dir, `../esm/icons/${moved[1]}.mjs`);
  const icon = await import(pathToFileURL(path).href);
  const nodes = icon.__iconData?.node ?? icon.__iconNode;
  if (!nodes) throw new Error(`no path data in ${file}: ${Object.keys(icon)}`);
  out[group] = nodes.map(([tag, { key, ...attrs }]) => [tag, attrs]);
}
writeFileSync(
  new URL("../src/content/group-icons.json", import.meta.url),
  `${JSON.stringify(out)}\n`,
);
