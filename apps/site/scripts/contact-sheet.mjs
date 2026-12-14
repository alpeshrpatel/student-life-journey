/**
 * Lays photos out in numbered sheets so a person can look at every one before it is committed
 * (CLAUDE.md, Images). `node scripts/contact-sheet.mjs <dir> [out-dir] [per-sheet]`, for example
 * `node scripts/contact-sheet.mjs public/destinations/cities /tmp/sheets 12`. The file name is
 * printed under each picture.
 */
import { mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const [dir, out = "/tmp/sheets", per = "12"] = process.argv.slice(2);
const names = readdirSync(dir)
  .filter((f) => /\.(webp|jpe?g)$/.test(f))
  .sort();
const cols = 4;
const W = 420;
const H = 280;
const L = 26;
mkdirSync(out, { recursive: true });
const perSheet = Number(per);
const prefix = dir.split("/").slice(-1)[0];
for (let s = 0; s * perSheet < names.length; s++) {
  const chunk = names.slice(s * perSheet, (s + 1) * perSheet);
  const rows = Math.ceil(chunk.length / cols);
  const layers = [];
  for (const [i, name] of chunk.entries()) {
    const x = (i % cols) * W;
    const y = Math.floor(i / cols) * (H + L);
    layers.push({
      input: await sharp(join(dir, name))
        .resize(W - 4, H - 4, { fit: "cover" })
        .toBuffer(),
      left: x + 2,
      top: y + 2,
    });
    const label = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${L}"><rect width="100%" height="100%" fill="#fff"/><text x="6" y="19" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" fill="#000">${name.replace(/\.(webp|jpe?g)$/, "")}</text></svg>`,
    );
    layers.push({ input: label, left: x, top: y + H });
  }
  const file = join(out, `${prefix}-${String(s + 1).padStart(2, "0")}.jpg`);
  await sharp({
    create: { width: cols * W, height: rows * (H + L), channels: 3, background: "#ddd" },
  })
    .composite(layers)
    .jpeg({ quality: 70 })
    .toFile(file);
  console.log(file);
}
