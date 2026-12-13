import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { SegmentedControl } from "glisse";

const icon = (children) => (
  <svg
    viewBox="0 0 24 24"
    width="19"
    height="19"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const face = (node, text) => (
  <span className="m-tab-face">
    {node}
    <i>{text}</i>
  </span>
);

const ITEMS = [
  { value: "home", label: face(icon(<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />), "首页") },
  {
    value: "urban",
    label: face(
      icon(
        <>
          <path d="M4.4 20.4V9.2l5-2.6v13.8" />
          <path d="M9.4 20.4h10.2V12l-6.4-2.7" />
          <path d="M12.6 14.4h1.4M12.6 17.2h1.4M16.4 14.4h1.4M16.4 17.2h1.4" />
        </>
      ),
      "建筑"
    ),
  },
  {
    value: "retail",
    label: face(
      icon(
        <>
          <path d="m12 3.4 8.2 4.1-8.2 4.1-8.2-4.1z" />
          <path d="m3.8 12 8.2 4.1 8.2-4.1" />
          <path d="m3.8 16.5 8.2 4.1 8.2-4.1" />
        </>
      ),
      "展示"
    ),
  },
  {
    value: "research",
    label: face(
      icon(
        <>
          <path d="m12 3.2 2.6 6.2 6.2 2.6-6.2 2.6L12 20.8l-2.6-6.2L3.2 12l6.2-2.6z" />
        </>
      ),
      "研究"
    ),
  },
  {
    value: "contact",
    label: face(
      icon(
        <>
          <rect x="3.2" y="5.6" width="17.6" height="12.8" rx="2" />
          <path d="m3.8 7 8.2 6 8.2-6" />
        </>
      ),
      "联系"
    ),
  },
];

const HREFS = {
  home: "/index.html",
  urban: "/category/urban.html",
  retail: "/category/retail.html",
  research: "/category/research.html",
  contact: "/contact.html",
};


const GEAR_PATH =
  "M12.00 2.70L12.24 2.70L12.49 2.71L12.73 2.73L12.97 2.75L13.19 2.95L13.36 3.41L13.48 4.03L13.56 4.68L13.62 5.25L13.70 5.65L13.85 5.77L14.01 5.82L14.17 5.87L14.33 5.93L14.49 5.99L14.64 6.06L14.80 6.13L14.95 6.21L15.10 6.29L15.29 6.30L15.62 6.08L16.08 5.72L16.59 5.32L17.11 4.97L17.56 4.76L17.85 4.77L18.04 4.93L18.22 5.09L18.40 5.25L18.58 5.42L18.75 5.60L18.91 5.78L19.07 5.96L19.23 6.15L19.24 6.44L19.03 6.89L18.68 7.41L18.28 7.92L17.92 8.38L17.70 8.71L17.71 8.90L17.79 9.05L17.87 9.20L17.94 9.36L18.01 9.51L18.07 9.67L18.13 9.83L18.18 9.99L18.23 10.15L18.35 10.30L18.75 10.38L19.32 10.44L19.97 10.52L20.59 10.64L21.05 10.81L21.25 11.03L21.27 11.27L21.29 11.51L21.30 11.76L21.30 12.00L21.30 12.24L21.29 12.49L21.27 12.73L21.25 12.97L21.05 13.19L20.59 13.36L19.97 13.48L19.32 13.56L18.75 13.62L18.35 13.70L18.23 13.85L18.18 14.01L18.13 14.17L18.07 14.33L18.01 14.49L17.94 14.64L17.87 14.80L17.79 14.95L17.71 15.10L17.70 15.29L17.92 15.62L18.28 16.08L18.68 16.59L19.03 17.11L19.24 17.56L19.23 17.85L19.07 18.04L18.91 18.22L18.75 18.40L18.58 18.58L18.40 18.75L18.22 18.91L18.04 19.07L17.85 19.23L17.56 19.24L17.11 19.03L16.59 18.68L16.08 18.28L15.62 17.92L15.29 17.70L15.10 17.71L14.95 17.79L14.80 17.87L14.64 17.94L14.49 18.01L14.33 18.07L14.17 18.13L14.01 18.18L13.85 18.23L13.70 18.35L13.62 18.75L13.56 19.32L13.48 19.97L13.36 20.59L13.19 21.05L12.97 21.25L12.73 21.27L12.49 21.29L12.24 21.30L12.00 21.30L11.76 21.30L11.51 21.29L11.27 21.27L11.03 21.25L10.81 21.05L10.64 20.59L10.52 19.97L10.44 19.32L10.38 18.75L10.30 18.35L10.15 18.23L9.99 18.18L9.83 18.13L9.67 18.07L9.51 18.01L9.36 17.94L9.20 17.87L9.05 17.79L8.90 17.71L8.71 17.70L8.38 17.92L7.92 18.28L7.41 18.68L6.89 19.03L6.44 19.24L6.15 19.23L5.96 19.07L5.78 18.91L5.60 18.75L5.42 18.58L5.25 18.40L5.09 18.22L4.93 18.04L4.77 17.85L4.76 17.56L4.97 17.11L5.32 16.59L5.72 16.08L6.08 15.62L6.30 15.29L6.29 15.10L6.21 14.95L6.13 14.80L6.06 14.64L5.99 14.49L5.93 14.33L5.87 14.17L5.82 14.01L5.77 13.85L5.65 13.70L5.25 13.62L4.68 13.56L4.03 13.48L3.41 13.36L2.95 13.19L2.75 12.97L2.73 12.73L2.71 12.49L2.70 12.24L2.70 12.00L2.70 11.76L2.71 11.51L2.73 11.27L2.75 11.03L2.95 10.81L3.41 10.64L4.03 10.52L4.68 10.44L5.25 10.38L5.65 10.30L5.77 10.15L5.82 9.99L5.87 9.83L5.93 9.67L5.99 9.51L6.06 9.36L6.13 9.20L6.21 9.05L6.29 8.90L6.30 8.71L6.08 8.38L5.72 7.92L5.32 7.41L4.97 6.89L4.76 6.44L4.77 6.15L4.93 5.96L5.09 5.78L5.25 5.60L5.42 5.42L5.60 5.25L5.78 5.09L5.96 4.93L6.15 4.77L6.44 4.76L6.89 4.97L7.41 5.32L7.92 5.72L8.38 6.08L8.71 6.30L8.90 6.29L9.05 6.21L9.20 6.13L9.36 6.06L9.51 5.99L9.67 5.93L9.83 5.87L9.99 5.82L10.15 5.77L10.30 5.65L10.38 5.25L10.44 4.68L10.52 4.03L10.64 3.41L10.81 2.95L11.03 2.75L11.27 2.73L11.51 2.71L11.76 2.70Z";

function SettingsFab() {
  return (
    <button type="button" className="m-setfab" aria-label="设置" title="设置" onClick={openSettings}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={GEAR_PATH} />
        <circle cx="12" cy="12" r="2.5" />
      </svg>
    </button>
  );
}

function openSettings() {
  try {
    if (window.__lpfLoadSettingsGlass) window.__lpfLoadSettingsGlass();
  } catch (e) {}
  const legacy = document.querySelector('.sb-item[data-nav="settings"] .sb-link');
  if (legacy) {
    legacy.click();
    return;
  }
  const panel = document.getElementById("settingsPanel");
  if (panel) panel.classList.add("is-open");
}

function currentTab() {
  const path = location.pathname;
  if (path.endsWith("/contact.html")) return "contact";
  const category = window.SITE_CAT?.[document.body.dataset.cat]?.slug;
  if (ITEMS.some(item => item.value === category)) return category;
  return ITEMS.find(item => path.endsWith(HREFS[item.value]))?.value || "home";
}

function App() {
  const [value, setValue] = useState(currentTab);
  const [phase, setPhase] = useState("");
  const wrapRef = useRef(null);
  const navigation = useRef(0);
  const cancelled = useRef(false);

  useEffect(() => {
    const el = wrapRef.current;
    let touch = null;
    let releaseTimer = 0;
    const clear = () => {
      clearTimeout(releaseTimer);
      clearTimeout(navigation.current);
      touch = null;
      setPhase("");
      setValue(currentTab());
    };
    function down(e) {
      if (!e.isPrimary || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !e.target.closest(".lg-tab")) return;
      clear();
      cancelled.current = false;
      touch = { id: e.pointerId, x: e.clientX, y: e.clientY, drag: false };
      setPhase("is-pressed");
    }
    function move(e) {
      if (!touch || e.pointerId !== touch.id || touch.drag) return;
      const dx = Math.abs(e.clientX - touch.x);
      const dy = Math.abs(e.clientY - touch.y);
      if (dy > 10 && dy > dx) cancelled.current = true;
      if (dx <= 6 || cancelled.current) return;
      touch.drag = true;
      setPhase("is-dragging");
    }
    function end(e) {
      if (!touch || e.pointerId !== touch.id) return;
      if (e.type === "lostpointercapture" && !e.target.matches(".lg-segmented")) return;
      const rect = el.getBoundingClientRect();
      cancelled.current ||= e.type !== "pointerup" || e.clientY < rect.top - 24 || e.clientY > rect.bottom + 24;
      const wasDrag = touch.drag;
      touch = null;
      if (cancelled.current) setValue(currentTab());
      setPhase(wasDrag ? "is-releasing" : "");
      if (wasDrag) releaseTimer = setTimeout(() => setPhase(""), 210);
    }
    const listeners = [
      [el,"pointerdown",down],[window,"pointermove",move],[window,"pointerup",end],
      [window,"pointercancel",end],[el,"lostpointercapture",end],
      [window,"pageshow",clear],[window,"pagehide",clear],[window,"blur",e=>{if(e.target===window)clear();}],
      [document,"visibilitychange",clear],[el,"keydown",()=>{cancelled.current=false;}]
    ];
    listeners.forEach(([node,event,fn])=>node.addEventListener(event,fn,true));
    return () => {
      listeners.forEach(([node,event,fn])=>node.removeEventListener(event,fn,true));
      clearTimeout(releaseTimer);
      clearTimeout(navigation.current);
    };
  }, []);

  function select(next) {
    if (cancelled.current) return;
    clearTimeout(navigation.current);
    setValue(next);
    const href = HREFS[next];
    if (!href || location.pathname === href || (next === "home" && location.pathname === "/")) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    navigation.current = setTimeout(() => location.assign(href), reduced ? 0 : 115);
  }
  return <>
    {createPortal(<SettingsFab />, document.body)}
    <div ref={wrapRef} className={("m-tabwrap " + phase).trim()}>
      <SegmentedControl aria-label="主导航" size="lg" items={ITEMS} value={value} onValueChange={select} />
    </div>
  </>;
}

function boot() {
  const nav = document.getElementById("mBotnav");
  if (!nav || nav.dataset.tabbar === "1") return;
  if (!document.documentElement.classList.contains("m-bottom-nav")) return;
  if (!document.getElementById("lpf-chroma")) document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden">
  <filter id="lpf-chroma" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
    <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="chR" />
    <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="chG" />
    <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="chB" />
    <feOffset in="chR" dx="1.25" dy="0" result="oR" />
    <feOffset in="chB" dx="-1.25" dy="0" result="oB" />
    <feBlend in="oR" in2="chG" mode="screen" result="rg" />
    <feBlend in="rg" in2="oB" mode="screen" result="rgb" />
  </filter>
</svg>`);
  nav.dataset.tabbar = "1";
  nav.classList.add("m-botnav--react");
  Array.from(nav.children).forEach((el) => el.setAttribute("data-mb-legacy", "1"));
  const host = document.createElement("div");
  host.className = "m-botnav__host";
  nav.appendChild(host);
  createRoot(host).render(<App />);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}

window.__lpfTabBarBoot = boot;
