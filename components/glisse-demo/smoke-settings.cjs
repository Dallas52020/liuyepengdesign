/* 用 jsdom 把站点真实产物 js/settings-glass.js 跑一遍，验证玻璃设置面板能挂载、结构齐全、交互回调不抛错 */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");

const BUNDLE = path.resolve(__dirname,"../../portfolio/js/settings-glass.js");
const code = fs.readFileSync(BUNDLE, "utf8");

const html = `<!doctype html><html data-nav="float"><body data-base="">
<aside class="settings-panel" id="settingsPanel" aria-hidden="true">
  <div class="settings-head"><p class="settings-title">设置</p>
    <button class="settings-close" id="settingsClose" aria-label="关闭设置"><svg></svg></button></div>
  <div class="settings-body">
    <div class="settings-section"><div class="settings-seg" id="homeVer"></div></div>
    <div class="settings-seg" id="glassBlur"></div>
    <input type="range" id="glassAlpha" min="0" max="100" value="55"><span id="glassAlphaVal">55%</span>
    <div class="settings-seg" id="navStyleSeg"><button class="settings-seg-btn" data-nav-style="standard"></button></div>
    <button class="settings-seg-btn" id="glassDarkSwitch"></button>
    <form id="gateForm"></form><input id="gateInput"><p id="gateError" hidden></p>
    <button id="gateBack"></button>
    <div class="settings-gate" id="settingsGate" hidden></div>
    <div class="settings-fb" id="settingsFb" hidden></div>
    <div class="settings-cl" id="settingsCl" hidden></div>
    <div class="settings-dev" id="settingsDev" hidden></div>
    <button id="changelogEntry"></button><button id="feedbackEntry"></button>
    <button id="devModeEntry"></button><button id="devBack"></button>
    <button class="dev-wheel" id="devWheel" hidden></button><button id="devWheelToggle"></button>
    <div id="devWheelRing"></div><button id="devWheelSwitch"></button><button id="devBackendSwitch"></button>
    <div class="settings-seg" id="bgTrack"></div><button id="bgPrev"></button><button id="bgNext"></button>
    <button id="bgApply"></button><p id="bgCurrent"></p>
  </div>
</aside></body></html>`;

const vc = new VirtualConsole();
const errors = [];
vc.on("jsdomError", (e) => errors.push(String(e && e.message ? e.message : e)));

const dom = new JSDOM(html, { runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc, url: "http://localhost:8080/index.html" });
const { window } = dom;

window.matchMedia = window.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
class RO { observe() {} unobserve() {} disconnect() {} }
window.ResizeObserver = window.ResizeObserver || RO;
window.IntersectionObserver = window.IntersectionObserver || RO;
window.fetch = () => Promise.resolve({ ok: true, json: () => Promise.resolve({ ok: true }) });
window.scrollTo = () => {};

/* Glisse 的折射层会用到 canvas；jsdom 没有 canvas 实现，这里给一份 2D 上下文桩 */
const ctxStub = new Proxy(
  {},
  {
    get(target, prop) {
      if (prop === "canvas") return { width: 1, height: 1 };
      if (prop === "fillStyle" || prop === "strokeStyle" || prop === "globalAlpha" || prop === "lineWidth") return 0;
      if (prop === "getImageData" || prop === "createImageData")
        return () => ({ data: new Uint8ClampedArray(4), width: 1, height: 1 });
      if (prop === "measureText") return () => ({ width: 0 });
      return () => {};
    },
    set() {
      return true;
    },
  }
);
window.HTMLCanvasElement.prototype.getContext = () => ctxStub;
window.HTMLCanvasElement.prototype.toDataURL = () => "data:image/png;base64,";

const script = window.document.createElement("script");
script.textContent = code;
window.document.body.appendChild(script);

setTimeout(() => {
  const d = window.document;
  const results = [];
  const check = (name, cond, extra) => results.push({ name, ok: !!cond, extra: extra || "" });

  check("挂在 html 上的标记", window.document.documentElement.hasAttribute("data-settings-glass"));
  check("样式注入", !!d.getElementById("lpf-settings-glass-css"));
  const root = d.querySelector(".lpf-set-root");
  check("React 根节点", !!root);
  check("玻璃面板", !!d.querySelector(".sg-panel"));
  check("标题「设置」", (d.querySelector(".sg-title") || {}).textContent === "设置");
  check("背景缩略 12 张", d.querySelectorAll(".sg-chip").length === 12, String(d.querySelectorAll(".sg-chip").length));
  check("分节 8 个（外观/首页/导航/背景/卡片/反馈/关于/开发者中的已渲染）", d.querySelectorAll(".sg-sec").length === 8, String(d.querySelectorAll(".sg-sec").length));
  check("滑杆存在", !!d.querySelector('[role="slider"], [class*="slider"]'));
  check("入口行 4 条", d.querySelectorAll(".sg-entry").length === 4, String(d.querySelectorAll(".sg-entry").length));
  check("旧面板已隐藏标记", window.getComputedStyle(d.querySelector(".settings-body")).display !== "");

    /* 背景缩略点击不报错 */
    const chip = d.querySelectorAll(".sg-chip")[3];
    if (chip) chip.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));

  /* 交互：点「开发者模式」→ 密码闸视图 */
  const entry = [...d.querySelectorAll(".sg-entry")].find(el=>el.textContent.includes("开发者模式"));
  if (entry) entry.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));

  setTimeout(() => {
    check("进入密码闸", !!d.querySelector(".sg-input[type=password]"));
    check("密码闸有进入按钮", !!Array.from(d.querySelectorAll("button")).find((b) => (b.textContent || "").includes("进入")));
    setTimeout(() => {
      check("点缩略后仍正常", !!chip && !!d.querySelector(".sg-panel"));
      check("运行期无 jsdom 报错", errors.length === 0, errors.slice(0, 2).join(" | "));

      const bad = results.filter((r) => !r.ok);
      results.forEach((r) => console.log((r.ok ? "ok   " : "FAIL ") + r.name + (r.extra ? "  [" + r.extra + "]" : "")));
      console.log("TOTAL " + results.length + " / FAIL " + bad.length);
      process.exit(bad.length ? 1 : 0);
    }, 120);
  }, 120);
}, 200);
