// Renders the PNG app icons from the two SVG sources (S-R2-001). The PNGs are committed, so a
// normal build never needs sharp. Run with `pnpm --filter @slj/web icons` after changing a source.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const dir = fileURLToPath(new URL("../public/icons/", import.meta.url));
const any = await readFile(`${dir}source.svg`);
const maskable = await readFile(`${dir}source-maskable.svg`);

const jobs = [
  [any, 192, "icon-192.png"],
  [any, 512, "icon-512.png"],
  [maskable, 512, "icon-maskable-512.png"],
  [any, 180, "apple-touch-icon-180.png"],
];
for (const [svg, size, name] of jobs) {
  const png = await sharp(svg, { density: 384 })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toBuffer();
  await writeFile(`${dir}${name}`, png);
  console.log(`${name} ${png.length} bytes`);
}
