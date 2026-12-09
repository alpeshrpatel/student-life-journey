import preact from "@astrojs/preact";
import { defineConfig } from "astro/config";

// A static site. Pages ship no JavaScript (S-R2-056, S-R2-057), except those in
// test/script-pages.json: Home's hero animation is a Preact component (no React runtime, ADR-0037).
export default defineConfig({
  output: "static",
  integrations: [preact()],
  site: process.env.PUBLIC_SITE_URL || "https://slj-site.landed.workers.dev",
  devToolbar: { enabled: false },
  vite: {
    // Fonts stay as files: the Content-Security-Policy does not allow `data:` fonts.
    build: { assetsInlineLimit: 0 },
    // The design tokens are read from apps/web (one source of colours).
    server: { fs: { allow: ["../.."] } },
  },
});
