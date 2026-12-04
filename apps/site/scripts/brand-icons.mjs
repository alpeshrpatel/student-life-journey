/**
 * Adds a brand mark from Simple Icons (CC0 icon data) for sites whose own icon could not be fetched.
 * Run: `node scripts/brand-icons.mjs`. Writes public/logos/<slug>.svg and the "Simple Icons" table in
 * public/logos/LICENSES.md. The marks stay their owners' trademarks (ADR-0032).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const icons = Object.values(require("simple-icons"));
const { version } = JSON.parse(
  readFileSync(new URL("../node_modules/simple-icons/package.json", import.meta.url), "utf8"),
);

/** Site name on the Resources page → Simple Icons slug. */
const WANTED = {
  Yelp: "yelp",
  Tripadvisor: "tripadvisor",
  Expedia: "expedia",
  Uber: "uber",
  Indeed: "indeed",
  Glassdoor: "glassdoor",
};
const MARKER = "## From Simple Icons";
const dir = new URL("../public/logos/", import.meta.url);
const slugOf = (name) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const today = new Date().toISOString().slice(0, 10);

const rows = [];
for (const [name, slug] of Object.entries(WANTED)) {
  const icon = icons.find((i) => i.slug === slug);
  if (!icon) throw new Error(`Simple Icons has no ${slug}`);
  const file = `${slugOf(name)}.svg`;
  writeFileSync(
    new URL(file, dir),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 28 28"><path fill="#${icon.hex}" d="${icon.path}"/></svg>\n`,
  );
  rows.push(
    `| ${file} | ${name} | Simple Icons ${version} (${slug}) | Owner's trademark; icon data CC0-1.0 | ${today} | The site owner (see ADR-0032)${icon.guidelines ? `; brand rules: ${icon.guidelines}` : ""} |`,
  );
}

const path = new URL("LICENSES.md", dir);
const before = readFileSync(path, "utf8").split(MARKER)[0].trimEnd();
writeFileSync(
  path,
  `${before}\n\n${MARKER}\n\nUsed where the site refused an automated request for its own icon.\n\n| File | Site | Fetched from | Licence or terms | Date | Removal requests |\n|---|---|---|---|---|---|\n${rows.join("\n")}\n`,
);
console.log(`${rows.length} brand marks written`);
