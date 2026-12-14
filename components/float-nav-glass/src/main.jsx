import { createRoot } from 'react-dom/client';
import App, { readNav } from './App.jsx';
import { CSS } from './navStyles.js';

const STYLE_ID = 'lpf-nav-glass-css';
const HOST_ID = 'lpf-nav-host';
const VERSION = '1.0.0';

let root = null;
let host = null;

function ensureStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const el = document.createElement('style');
  el.id = STYLE_ID;
  el.textContent = CSS;
  document.head.appendChild(el);
}

function want() {
  const html = document.documentElement;
  return html.getAttribute('data-nav') === 'float' && window.innerWidth > 1000;
}

function isDark() {
  return document.documentElement.classList.contains('glass-dark');
}

function mount() {
  if (root) return true;
  const sb = document.querySelector('.sidebar');
  if (!sb) return false;
  const data = readNav(sb);
  if (!data || !data.groups.length) return false;
  ensureStyle();
  host = document.createElement('div');
  host.id = HOST_ID;
  document.body.appendChild(host);
  root = createRoot(host);
  root.render(<App data={data} dark={isDark()} />);
  document.documentElement.setAttribute('data-glass-nav', '');
  sb.classList.add('is-glass-react');
  return true;
}

function unmount() {
  if (root) { root.unmount(); root = null; }
  if (host && host.parentNode) host.parentNode.removeChild(host);
  host = null;
  document.documentElement.removeAttribute('data-glass-nav');
  if (window.innerWidth <= 1000) document.documentElement.classList.remove('sb-collapsed');
  const sb = document.querySelector('.sidebar');
  if (sb) sb.classList.remove('is-glass-react');
}

function sync() {
  if (want()) mount();
  else unmount();
}

function boot() {
  sync();
  const html = document.documentElement;
  new MutationObserver(sync).observe(html, { attributes: true, attributeFilter: ['data-nav'] });
  new MutationObserver(() => {
    if (!root) return;
    const sb = document.querySelector('.sidebar');
    if (sb) root.render(<App data={readNav(sb)} dark={isDark()} />);
  }).observe(html, { attributes: true, attributeFilter: ['class'] });
  let t = 0;
  window.addEventListener('resize', () => {
    clearTimeout(t);
    t = setTimeout(sync, 160);
  });
}

window.__LPFNavGlass = { mount, unmount, sync, version: VERSION };

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
