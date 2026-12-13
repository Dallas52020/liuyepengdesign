import { createRoot } from "react-dom/client";
import SiteSettings from "./SiteSettings.jsx";
import { CSS } from "./styles.js";

const html = document.documentElement;

function boot() {
  if (html.hasAttribute("data-settings-glass")) return;
  const panel = document.getElementById("settingsPanel");
  if (!panel) return;

  html.setAttribute("data-settings-glass", "1");

  if (!document.getElementById("lpf-settings-glass-css")) {
    const style = document.createElement("style");
    style.id = "lpf-settings-glass-css";
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  const host = document.createElement("div");
  host.className = "lpf-set-root";
  host.style.cssText = "position:absolute;inset:0;";
  panel.appendChild(host);
  createRoot(host).render(<SiteSettings />);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}

window.__LPFSetGlass = { boot };
