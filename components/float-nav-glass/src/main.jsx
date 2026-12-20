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

import { GLASS, bend, createBackdropLens, refractsBackdrop } from 'glisse';

const lenses = new Map();
let frame;
function previewOptics(knob, sample, shared) {
  cancelAnimationFrame(frame);
  for (const [el, lens] of lenses) {
    if (!shared && (el !== knob || !sample)) {
      lens.stop();
      lenses.delete(el);
    }
  }
  if (!sample && !shared) return;
  frame = requestAnimationFrame(() => {
    const targets = new Map();
    if (shared) {
      document.querySelectorAll('.lpf-collapse,.lpf-searchbtn,.lpf-setbtn,.m-setfab,.m-search,.back-top-fab,#sbMenuBtn,.sg-head button')
        .forEach(el => { if (!el.closest('[inert]')) targets.set(el, shared); });
    }
    if (sample || shared) targets.set(knob, sample || shared);
    const paperTone = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#ffffff';
    const source = !refractsBackdrop() && [...document.querySelectorAll('main')].find(el => el.offsetWidth);
    for (const [el, lens] of lenses) {
      const v = targets.get(el);
      if (v?.bend && v.band && el.offsetWidth && lens.source === source) continue;
      lens.stop();
      lenses.delete(el);
    }
    for (const [el, v] of targets) {
      if (!v.band || !v.bend || !el.offsetWidth || !el.offsetHeight) continue;
      const current = lenses.get(el);
      const options = current?.options || { ...GLASS };
      Object.assign(options, { paperTone, depth: v.band / 200, profile: 2 ** ((60 - v.curve) / 60) });
      const props = ['--lg-glass-bend','--lg-glass-dispersion','--lg-blur','--lg-filter','--lg-rim','--lg-gain','--lg-saturate'];
      const old = props.map(k => el.style.getPropertyValue(k));
      el.style.setProperty(props[0], v.bend);
      el.style.setProperty(props[1], v.split);
      const unit = parseFloat(getComputedStyle(el).getPropertyValue('--sample-unit')) || 1;
      el.style.setProperty(props[2], v.blur * unit + 'px');
      el.style.setProperty('--lg-gain', '1');
      el.style.setProperty('--lg-saturate', String(v.sat / 100));
      if (!refractsBackdrop()) el.style.setProperty('--lg-filter', 'saturate(' + v.sat / 100 + ')');
      if (current) {
        current.refit();
        continue;
      }
      let stop, refit;
      if (refractsBackdrop()) {
        const lens = createBackdropLens(el, options);
        lens.update(1);
        refit = () => {
          lens.refit();
          el.style.setProperty('--sample-filter', el.style.getPropertyValue('--lg-filter'));
        };
        refit();
        stop = () => lens.destroy();
      } else if (source) {
        ({ stop, refit } = bend(el, source, options));
      }
      lenses.set(el, { source, options, refit: refit || (() => {}), stop() {
        stop?.();
        el.style.removeProperty('--sample-filter');
        props.forEach((k,i) => el.style.setProperty(k,old[i]));
      }});
    }
  });
}

const existing = window.__LPFNavGlass;
window.__LPFNavGlass = existing || { mount, unmount, sync, version: VERSION };
window.__LPFNavGlass.previewOptics ??= previewOptics;

window.dispatchEvent(new Event('lpf:optics-ready'));

if (!existing && document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else if (!existing) {
  boot();
}
