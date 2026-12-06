import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const publicDir = resolve(__dirname, "../../public");

interface ManifestIcon {
  src: string;
  sizes: string;
  purpose: string;
}
interface Manifest {
  name: string;
  short_name: string;
  start_url: string;
  scope: string;
  display: string;
  icons: ManifestIcon[];
  shortcuts: { name: string; url: string }[];
}
const manifest = JSON.parse(
  readFileSync(resolve(publicDir, "manifest.webmanifest"), "utf8"),
) as Manifest;

describe("web app manifest (S-R2-001)", () => {
  it("is installable: standalone, scoped to the app, opens on the dashboard", () => {
    expect(manifest.display).toBe("standalone");
    expect(manifest.scope).toBe("/");
    expect(manifest.start_url.startsWith("/dashboard")).toBe(true);
    expect(manifest.name.length).toBeGreaterThan(0);
    expect(manifest.short_name.length).toBeLessThanOrEqual(12);
  });

  it("lists 192 and 512 icons for any use plus a maskable one", () => {
    const sizes = manifest.icons.filter((i) => i.purpose === "any").map((i) => i.sizes);
    expect(sizes).toEqual(expect.arrayContaining(["192x192", "512x512"]));
    expect(manifest.icons.some((i) => i.purpose === "maskable")).toBe(true);
  });

  it("points every icon at a file that exists", () => {
    for (const icon of manifest.icons) {
      expect(existsSync(resolve(publicDir, `.${icon.src}`)), icon.src).toBe(true);
    }
    expect(existsSync(resolve(publicDir, "icons/apple-touch-icon-180.png"))).toBe(true);
  });

  it("offers the three shortcuts and keeps every URL inside the scope", () => {
    expect(manifest.shortcuts.map((s) => s.name)).toEqual(["Tasks", "Housing", "Chat"]);
    for (const shortcut of manifest.shortcuts) expect(shortcut.url.startsWith("/")).toBe(true);
  });

  it("is linked from index.html without blocking zoom (D-17)", () => {
    const html = readFileSync(resolve(__dirname, "../../index.html"), "utf8");
    expect(html).toContain('rel="manifest" href="/manifest.webmanifest"');
    expect(html).not.toContain("maximum-scale");
    expect(html).not.toContain("user-scalable");
  });
});
