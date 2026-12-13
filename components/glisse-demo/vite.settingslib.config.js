import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";




export default defineConfig({
  root,
  plugins: [react()],
  define: { "process.env.NODE_ENV": '"production"' },
  build: {
    lib: {
      entry: "src/site/entry.jsx",
      formats: ["iife"],
      name: "LPFSetGlass",
      fileName: () => "settings-glass.js",
    },
    outDir: ".build/settings",
    emptyOutDir: false,
    cssCodeSplit: false,
    minify: "oxc",
    rollupOptions: { output: { codeSplitting: false } },
  },
});
