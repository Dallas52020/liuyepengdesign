import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root,
  plugins: [react()],
  // React 19 的产物仍会读 process.env.NODE_ENV，浏览器里没有 process，必须编译期替换掉
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    lib: {
      entry: 'src/main.jsx',
      formats: ['iife'],
      name: 'LPFNavGlass',
      fileName: () => 'nav-glass.js',
    },
    cssCodeSplit: false,
    minify: 'oxc',
    rollupOptions: { output: { codeSplitting: false } },
  },
});
