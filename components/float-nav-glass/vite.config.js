import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// WebKit draws DOM text into a transparent, premultiplied texture. Averaging
// coverage erases the colour separation on black type. Recompose each channel
// against the page colour, leaving unsampled areas fully transparent.
function drawnDispersion(source) {
  const patches = [
    ['uniform float split;\nin vec2 st;\nout vec4 colour;\n\nvec4 at(',
     'uniform float split;\nuniform vec4 paperTone;\nin vec2 st;\nout vec4 colour;\n\nvec4 at('],
    ['colour = vec4(red.r, green.g, blue.b, (red.a + green.a + blue.a) / 3.0);',
     `vec3 coverage = vec3(red.a, green.a, blue.a);
  float alpha = max(coverage.r, max(coverage.g, coverage.b));
  vec3 rgb = vec3(red.r, green.g, blue.b);
  if (paperTone.a > 0.0) {
    colour = vec4(rgb + (alpha - coverage) * paperTone.rgb, alpha);
  } else {
    colour = vec4(rgb, (red.a + green.a + blue.a) / 3.0);
  }`],
    ['step(BEND, "size", "window", "origin", "scale", "reach", "split")',
     'step(BEND, "size", "window", "origin", "scale", "reach", "split", "paperTone")'],
    ['gl.uniform1f(bent.split, dispersion);',
     'gl.uniform1f(bent.split, dispersion); gl.uniform4f(bent.paperTone, ...parse(pen, options.paperTone || "transparent"));']
  ];
  for (const [before, after] of patches) {
    if (!source.includes(before)) throw Error('Review Glisse drawn lens shader');
    source = source.replace(before, after);
  }
  return source;
}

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
      return drawnDispersion(code.slice(0, start) + custom + code.slice(end))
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
