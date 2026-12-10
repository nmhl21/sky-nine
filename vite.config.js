import { defineConfig } from "vite";

// Static build: relative base so dist/ can be served from any path
// (GitHub Pages, itch.io, or any static host) with zero external requests.
export default defineConfig({
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
});
