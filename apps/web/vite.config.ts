import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Offline app shell (S-R2-002). The manifest is the hand-written public/manifest.webmanifest.
    // No runtime caching: API data offline comes only from the per-account saved query cache, so
    // sign-out can clear it and no response is ever served to the wrong person.
    VitePWA({
      strategies: "generateSW",
      registerType: "prompt",
      injectRegister: false,
      manifest: false,
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,jpg,woff2,webmanifest}"],
        globIgnores: ["destinations/**"],
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/api\//],
        // Only the public destination photos, kept after the first view so the hero still has its
        // picture offline. Never /api: that data comes from the per-account saved copy.
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith("/destinations/"),
            handler: "CacheFirst",
            options: {
              cacheName: "destinations",
              expiration: { maxEntries: 30, maxAgeSeconds: 30 * 24 * 60 * 60 },
            },
          },
        ],
        cleanupOutdatedCaches: true,
        clientsClaim: false,
        skipWaiting: false,
      },
    }),
  ],
  define: {
    "import.meta.env.VITE_APP_VERSION": JSON.stringify(
      process.env.GITHUB_SHA?.slice(0, 7) ?? "dev",
    ),
  },
  server: { port: 5173, proxy: { "/api": "http://localhost:8787" } },
  build: { outDir: "dist" },
});
