import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    "import.meta.env.VITE_APP_VERSION": JSON.stringify(
      process.env.GITHUB_SHA?.slice(0, 7) ?? "dev",
    ),
  },
  server: { port: 5173, proxy: { "/api": "http://localhost:8787" } },
  build: { outDir: "dist" },
});
