import { defineConfig } from "astro/config";

// A static site with no client framework: pages ship no JavaScript (S-R2-056, S-R2-057).
export default defineConfig({
  output: "static",
  site: process.env.PUBLIC_SITE_URL || "https://slj-site.amargajananmohite200.workers.dev",
  devToolbar: { enabled: false },
  vite: {
    // Fonts stay as files: the Content-Security-Policy does not allow `data:` fonts.
    build: { assetsInlineLimit: 0 },
    // The design tokens are read from apps/web (one source of colours).
    server: { fs: { allow: ["../.."] } },
  },
});
