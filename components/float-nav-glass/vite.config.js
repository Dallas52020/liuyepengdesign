import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root,
  plugins: [{
    // Glisse 1.0.2 keeps the lens helpers private. Fail loudly on upstream changes.
    name: 'sample-optics',
    enforce: 'pre',
    transform(code, id) {
      if (!id.replaceAll('\\', '/').endsWith('/glisse/dist/index.js')) return;
      const profile = 'bezel(-pull.edge / depth)';
      const start = code.indexOf('function bend(element, source) {');
      const end = code.indexOf('const VAST', start);
      if (start < 0 || end < start || !code.includes(profile)) this.error('Review Glisse optical adapter');
      const custom = code.slice(start, end).replace('bend(element, source)', 'bend(element, source, optics = GLASS)')
        .replaceAll(', GLASS', ', optics');
      return (code.slice(0, start) + custom + code.slice(end))
        .replace(profile, 'bezel(Math.pow(-pull.edge / depth, options.profile ?? 1))')
        + '\nexport { GLASS, bend, createBackdropLens, refractsBackdrop };';
    }
  }, react()],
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
