/**
 * Platform marks (Instagram, YouTube, Facebook, X, TikTok) beside the official city accounts on the
 * city guides, from Simple Icons (CC0 icon data). Run: `node scripts/platform-icons.mjs`. Writes
 * public/platforms/<slug>.svg and public/platforms/LICENSES.md. The marks stay their owners'
 * trademarks (ADR-0032). Kept apart from public/logos, which holds only Resources sites.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const icons = Object.values(require("simple-icons"));
const { version } = JSON.parse(
  readFileSync(new URL("../node_modules/simple-icons/package.json", import.meta.url), "utf8"),
);
const dir = new URL("../public/platforms/", import.meta.url);
const today = new Date().toISOString().slice(0, 10);
const rows = [];
for (const slug of ["instagram", "youtube", "facebook", "x", "tiktok"]) {
  const icon = icons.find((i) => i.slug === slug);
  if (!icon) throw new Error(`Simple Icons has no ${slug}`);
  writeFileSync(
    new URL(`${slug}.svg`, dir),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 28 28"><path fill="#${icon.hex}" d="${icon.path}"/></svg>\n`,
  );
  rows.push(
    `| ${slug}.svg | ${icon.title} | Simple Icons ${version} (${slug}) | Owner's trademark; icon data CC0-1.0 | ${today} |`,
  );
}
writeFileSync(
  new URL("LICENSES.md", dir),
  `# Platform marks\n\nShown beside official city accounts on the city guides. We are not affiliated with these companies; see ADR-0032 for removal requests.\n\n| File | Platform | Fetched from | Licence or terms | Date |\n|---|---|---|---|---|\n${rows.join("\n")}\n`,
);
console.log(`${rows.length} platform marks written`);
