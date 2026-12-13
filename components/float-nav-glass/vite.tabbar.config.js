import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  root,
  plugins: [react()],
  define: { "process.env.NODE_ENV": '"production"' },
  build: {
    outDir: ".build/tabbar",
    emptyOutDir: false,
    minify: "oxc",
    lib: {
      entry: "src/tabbar.jsx",
      formats: ["iife"],
      name: "LPFTabBar",
      fileName: () => "tabbar.js",
    },
    rollupOptions: {
      output: { codeSplitting: false },
    },
    cssCodeSplit: false,
  },
});
