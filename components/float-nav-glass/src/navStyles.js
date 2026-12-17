/* 悬浮导航（Glisse 版）自有样式：面板内容排版仍用站点既有字体与色板，
   只把「面板 / 游标 / 飞出」交给 React 渲染。用 JS 注入，免得再增一个 css 文件。 */
export const CSS = `
.lpf-root { position: fixed; left: 24px; top: 50%; transform: translateY(-50%); z-index: 1000; pointer-events: none; }
.lpf-setfab { position: fixed; top: 24px; right: 24px; z-index: 1010; pointer-events: auto; }
.lpf-setfab .lpf-setbtn { border-radius: 999px; color: var(--ink, #101010); width: 48px; height: 48px; min-width: 48px; }
.lpf-root[data-theme="dark"] .lpf-setbtn, .lpf-setfab[data-theme="dark"] .lpf-setbtn { color: #fff; }
.lpf-setfab .lpf-setbtn svg { width: 18px; height: 18px; display: block; }
body:has(.settings-panel.is-open) .lpf-setfab { opacity: 0; visibility: hidden; }
.lpf-root *, .lpf-root *::before, .lpf-root *::after { box-sizing: border-box; }
.lpf-panel { pointer-events: auto; display: flex; flex-direction: column; gap: 0;
  max-height: calc(100vh - 48px); padding: 24px 0; overflow: hidden;
  transition: width .46s cubic-bezier(.4, 0, .2, 1); }
.lpf-scroll { overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 0; }
.lpf-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; height: 48px; padding: 0 24px; }
.lpf-root .lpf-brand { height: 48px; max-height: 48px; overflow: hidden; display: flex; align-items: center; }
.lpf-root .lpf-brand .brand-logo { height: 22px; width: auto; display: block; }
.lpf-root .lpf-brand .sb-brand-txt { display: block; line-height: 1.1; }
.lpf-root .lpf-brand .brand-ver { display: none; }
/* 品牌区（CONTAINER 字标 + PORTFOLIO）在展开时最后出现：
   宽度补完前保持不可见，避免被还只有 72px 的面板从左裁出半截。 */
@keyframes lpf-brand-in { from { opacity: 0; } to { opacity: 1; } }
.lpf-root[data-expanded="true"] .lpf-brand { animation: lpf-brand-in .22s ease .46s both; }
.lpf-root .lpf-brand { flex-wrap: nowrap; white-space: nowrap; }
.lpf-root .lpf-brand .brand-logo { flex: 0 0 auto; }
.lpf-root .lpf-brand .sb-brand-txt { flex: 0 0 auto; white-space: nowrap; }

.lpf-brand { text-decoration: none; color: var(--ink, #000); display: flex; align-items: center; gap: 8px; min-width: 0; }
.lpf-brand .brand-logo { display: block; width: 104px; height: auto; fill: currentColor; }
.lpf-brand .brand-en { font-size: 10px; letter-spacing: .14em; text-transform: uppercase; opacity: .5; }
.lpf-brand .brand-ver { display: none; }
.lpf-root[data-expanded="true"] .lpf-brand .brand-ver { display: inline-flex; gap: 2px; font-size: 9px; opacity: .42; }
.lpf-collapse { flex: none; }
  .lpf-root .lg-button.lpf-collapse { width: 48px; height: 48px; min-width: 48px; }
.lpf-search { padding: 0 24px 12px; }
/* 宽度接近展开值时淡入文字 */
.lpf-root .lpf-label, .lpf-root .lpf-count { transform: translate3d(0, -7px, 0); will-change: opacity, transform; }
.lpf-root[data-expanded="false"] .lpf-count,
.lpf-root[data-expanded="false"] .lpf-label {
  opacity: 0;
  transform: translate3d(0, -7px, 0);
  transition: opacity .12s linear, transform .12s linear;
}
.lpf-root[data-expanded="true"] .lpf-label,
.lpf-root[data-expanded="true"] .lpf-count {
  opacity: 1;
  transform: translate3d(0, 0, 0);
  transition: opacity .22s ease, transform .3s cubic-bezier(.22, .8, .2, 1);
  transition-delay: .19s;
}
.lpf-root[data-expanded="false"] .lpf-foot { visibility: hidden; }
.lpf-root[data-expanded="false"] .lpf-group-title { visibility: hidden; opacity: 0; }
.lpf-group { padding: 0; }
.lpf-group-title { margin: 0; padding: 0 24px; font-size: 10px; letter-spacing: .16em; color: var(--muted, rgba(0,0,0,.45)); font-weight: 500; height: 24px; display: flex; align-items: center; white-space: nowrap; overflow: hidden; }
.lpf-list { list-style: none; margin: 0; padding: 0; position: relative; }
.lpf-row { position: relative; display: flex; align-items: center; gap: 0; height: 48px; margin: 0 12px; padding: 0; overflow: hidden;
  border-radius: 999px; color: var(--ink, #000); text-decoration: none; background: none; border: 0; width: calc(100% - 24px);
  font: inherit; font-size: 13.5px; line-height: 1; cursor: pointer; z-index: 2; text-align: left; }
.lpf-root[data-expanded="false"] .lpf-row { justify-content: flex-start; margin: 0 12px; width: calc(100% - 24px); }
.lpf-root[data-expanded="false"] .lpf-panel { padding: 24px 0; }
/* 收起态的胶囊改用「字段玻璃」材质：与展开按钮（lg-button 的 field glass）同一套
   内辉光、外发丝与两侧阴影、边沿受光，避免只剩一层模糊。 */
.lpf-root[data-expanded="false"] .lg-glass.lpf-panel { overflow: hidden;
  --lg-glass: var(--lg-field-glass);
  --lg-saturate: var(--lg-field-saturate);
  --lg-gain: var(--lg-field-gain);
  --lg-rim-shine: var(--lg-field-shine);
  --lg-rim-lit: along;
  box-shadow:
    inset 0 4px 10px var(--lg-field-inner),
    0 0 0 0.5px var(--lg-field-outline),
    1.5px 0 0 -0.5px var(--lg-field-shade),
    -1.5px 0 0 -0.5px var(--lg-field-shade),
    0 1px 3px var(--lg-drop);
}
.lpf-root[data-expanded="false"] .lpf-head { justify-content: center; padding: 0; }
.lpf-root[data-expanded="false"] .lpf-scroll { overflow: visible; }
.lpf-row:hover { color: var(--ink, #000); }
.lpf-ico { flex: 0 0 48px; width: 48px; height: 48px; display: inline-flex; align-items: center; justify-content: center; }
.lpf-ico svg { width: 18px; height: 18px; stroke: currentColor; }
.lpf-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding-right: 6px; }
.lpf-count { flex: none; font-size: 10.5px; color: var(--muted, rgba(0,0,0,.45)); font-variant-numeric: tabular-nums; padding-right: 12px; }
.lpf-toggle { flex: none; width: 20px; height: 20px; border: 0; background: none; color: var(--muted); font: inherit; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; padding: 0; }
.lpf-root[data-expanded="false"] .lpf-toggle { display: none; }
.lpf-pill { position: absolute; left: 8px; right: 8px; border-radius: 999px; transition: transform .28s cubic-bezier(.32,.72,0,1), height .28s cubic-bezier(.32,.72,0,1), opacity .18s linear;
  pointer-events: none; z-index: 1; }
.lpf-pill--hover { background: rgba(255,255,255,.42); box-shadow: inset 0 0 0 1px rgba(255,255,255,.55); opacity: 0; }
.lpf-pill--hover.is-on { opacity: 1; }
.lpf-pill--cursor { background: var(--accent, #D2352C); box-shadow: 0 6px 18px -8px rgba(210,53,44,.5); opacity: 0; }
.lpf-pill--cursor.is-on { opacity: 1; }
.lpf-root[data-expanded="false"] .lpf-pill { left: 12px; right: 12px; border-radius: 999px; }
  /* 悬停色块挂在行元素内部：贴合行本身，展开/收起都不需要重新定位 */
  .lpf-root .lpf-row > .lpf-pill--hover {
    position: absolute;
    inset: 0;
    left: 0;
    right: 0;
    top: 0;
    bottom: 0;
    width: auto;
    height: auto;
    transform: none;
    border-radius: inherit;
    z-index: 0;
    transition: opacity .18s linear;
  }
  .lpf-root .lpf-row > .lpf-pill--cursor { position: absolute; inset: 0; left: 0; right: 0; top: 0; bottom: 0; width: auto; height: auto; transform: none; border-radius: inherit; z-index: 0; }
  .lpf-row > *:not(.lpf-pill) { position: relative; z-index: 1; }
/* 收起态预选：同一种灰，但比选中态浅一半，看得出「将要选中」而不抢选中态 */
.lpf-root[data-expanded="false"] .lpf-pill--hover {
  background: rgba(16, 16, 16, .055);
  box-shadow: none;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
}
.lpf-root[data-theme="dark"][data-expanded="false"] .lpf-pill--hover {
  background: rgba(255, 255, 255, .09);
  box-shadow: none;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
}
/* 收起态选中：一层半透明灰（能透出玻璃背后的背景），图标保持深色以求对比 */
.lpf-root[data-expanded="false"] .lpf-pill--cursor {
  background: rgba(16, 16, 16, .11);
  box-shadow: none;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
}
.lpf-root[data-theme="dark"][data-expanded="false"] .lpf-pill--cursor {
  background: rgba(255, 255, 255, .18);
  box-shadow: none;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
}
.lpf-root[data-expanded="false"] .lpf-row.is-active { color: var(--ink, #000); }
.lpf-root[data-expanded="false"] .lpf-row.is-active .lpf-count { color: var(--muted); }
/* 收起态拖动：整条导航是竖向滑轨，按住选中块拖，拖起来才变成液态玻璃 */
.lpf-root[data-expanded="false"] nav { touch-action: none; cursor: grab; }
.lpf-root[data-expanded="false"] nav:active { cursor: grabbing; }
.lpf-root[data-expanded="false"] .lpf-row { -webkit-user-drag: none; user-select: none; }
.lpf-pill--cursor.is-drag { transition: none !important; will-change: transform; }
.lpf-pill--cursor.is-drag ~ .lpf-pill--hover { opacity: 0 !important; }
.lpf-root[data-expanded="false"] .lpf-pill--cursor.is-drag {
  background: rgba(16, 16, 16, .13);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, .55),
    inset 0 1px 0 rgba(255, 255, 255, .7),
    inset 0 -8px 14px -10px rgba(16, 16, 16, .18),
    0 8px 20px -8px rgba(16, 16, 16, .3);
  backdrop-filter: blur(6px) saturate(180%);
  -webkit-backdrop-filter: blur(6px) saturate(180%);
}
.lpf-root[data-theme="dark"][data-expanded="false"] .lpf-pill--cursor.is-drag {
  background: rgba(255, 255, 255, .2);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, .38),
    inset 0 1px 0 rgba(255, 255, 255, .5);
}
.lpf-row.is-active { color: #fff; }
.lpf-row.is-active .lpf-count { color: rgba(255,255,255,.75); }
.lpf-foot { padding: 8px 12px 2px; border-top: 1px solid var(--line-soft, rgba(0,0,0,.08)); margin-top: 6px; }
.lpf-foot .lpf-group-title { padding-left: 6px; }
.lpf-contact { list-style: none; margin: 0; padding: 0 6px; display: flex; flex-direction: column; gap: 3px; }
.lpf-contact li { font-size: 10.5px; color: var(--muted, rgba(0,0,0,.45)); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lpf-contact a { color: inherit; text-decoration: none; }
.lpf-fly { position: fixed; z-index: 990; pointer-events: auto; border-radius: 22px; padding: 14px 16px 12px; min-width: 268px; max-width: 340px;
  animation: lpfFlyIn .22s cubic-bezier(.2,.8,.2,1) both; }
@keyframes lpfFlyIn { from { opacity: 0; transform: translate3d(-6px,0,0) } to { opacity: 1; transform: none } }
.lpf-fly-head { display: flex; align-items: baseline; gap: 8px; padding-bottom: 8px; }
.lpf-fly-no { font-size: 10px; color: var(--muted); font-variant-numeric: tabular-nums; }
.lpf-fly-title { font-size: 13px; font-weight: 600; color: var(--ink); flex: 1; }
.lpf-fly-all { font-size: 10.5px; color: var(--muted); text-decoration: none; }
.lpf-fly-item { display: flex; flex-direction: column; gap: 2px; padding: 7px 0; border-top: 1px solid var(--line-soft, rgba(0,0,0,.07)); text-decoration: none; color: var(--ink); }
.lpf-fly-item .t { font-size: 12.5px; }
.lpf-fly-item .m { font-size: 10px; color: var(--muted); }
.lpf-results { position: absolute; left: 12px; right: 12px; top: 100%; margin-top: 6px; z-index: 5; border-radius: 16px; padding: 6px; max-height: 300px; overflow: auto; }
.lpf-result { display: flex; align-items: baseline; gap: 8px; padding: 7px 8px; border-radius: 10px; text-decoration: none; color: var(--ink); }
.lpf-result:hover { background: rgba(255,255,255,.4); }
.lpf-result .t { font-size: 12.5px; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lpf-result .c { font-size: 9.5px; color: var(--muted); flex: none; }
.lpf-empty { padding: 10px 8px; font-size: 11.5px; color: var(--muted); }
/* 展开态：与收起态、设置圆钮同一套字段玻璃材质 */
.lpf-root[data-expanded="true"] .lg-glass.lpf-panel {
  --lg-glass: var(--lg-field-glass);
  --lg-saturate: var(--lg-field-saturate);
  --lg-gain: var(--lg-field-gain);
  --lg-rim-shine: var(--lg-field-shine);
  --lg-rim-lit: along;
  box-shadow: inset 0 4px 10px var(--lg-field-inner), 0 0 0 0.5px var(--lg-field-outline),
    1.5px 0 0 -0.5px var(--lg-field-shade), -1.5px 0 0 -0.5px var(--lg-field-shade),
    0 1px 3px var(--lg-drop);
}

/* 展开态的预选与选中：纯半透明灰，不叠内辉光/描边/磨砂（与收起态一致） */
.lpf-root[data-expanded="true"] .lpf-pill--hover {
  background: rgba(16, 16, 16, .055);
  box-shadow: none;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
}
.lpf-root[data-theme="dark"][data-expanded="true"] .lpf-pill--hover {
  background: rgba(255, 255, 255, .09);
}
.lpf-root[data-expanded="true"] .lpf-pill--cursor {
  background: rgba(16, 16, 16, .11);
  box-shadow: none;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
}
.lpf-root[data-theme="dark"][data-expanded="true"] .lpf-pill--cursor {
  background: rgba(255, 255, 255, .18);
}

.lpf-root[data-expanded="true"] .lpf-row.is-active { color: var(--ink, #000); }
.lpf-root[data-expanded="true"] .lpf-row.is-active .lpf-count { color: var(--muted, #666); }
.lpf-root[data-theme="dark"][data-expanded="true"] .lpf-row.is-active { color: #fff; }
.lpf-root[data-theme="dark"][data-expanded="true"] .lpf-row.is-active .lpf-count { color: rgba(255, 255, 255, .75); }

@media (hover: hover) {
  .lpf-collapse, .lpf-setbtn, .lpf-row { transform-origin: center center; transition: scale .26s cubic-bezier(.2,.8,.2,1), background-color .18s linear, color .18s linear; }
  .lpf-setbtn:hover { scale: 1.15; }
  .lpf-collapse:hover { scale: 1.15; }
}
  /* One reversible width transition. Results stay outside the clipped surface. */
  html .lpf-root .lpf-searchbox[data-open] {
    position:absolute; pointer-events:auto; left:12px; bottom:calc(100% + 24px);
    height:48px; padding:0; z-index:3; overflow:visible;
    transition:width .32s cubic-bezier(.25,.8,.25,1);
  }
  .lpf-root .lpf-searchbox > .lpf-searchbtn {
    display:flex; align-items:center; position:relative; width:100%; height:48px;
    padding:0; overflow:hidden; overflow:clip; color:var(--ink,#101010);
  }
  .lpf-searchbox .lpf-searchbtn button {
    display:grid; place-items:center; flex:none; width:48px; height:48px;
    background:none; border:none; padding:0; color:inherit; cursor:pointer;
  }
  .lpf-searchbox .lpf-searchbtn button:focus-visible {outline:2px solid currentColor;outline-offset:-5px;border-radius:50%}
  .lpf-searchbox .lpf-search-entry {
    flex:0 0 228px; min-width:0; display:flex; align-items:center; height:48px;
    opacity:0; transition:opacity .12s ease; pointer-events:none;
  }
  .lpf-searchbox[data-open="true"] .lpf-search-entry {opacity:1; pointer-events:auto; transition-delay:.06s}
  .lpf-search-entry input {
    flex:1; min-width:0; height:100%; border:0; padding:0 12px 0 0; outline:none;
    font:400 16px/1.3 var(--cjk,system-ui); background:transparent; color:inherit;
  }
  .lpf-search-entry input::placeholder {color:currentColor;opacity:.6}
  .lpf-search-entry button {font-size:22px}
  .lpf-root .lpf-searchbox > .lpf-results {left:0;right:0;width:276px}
  .lpf-searchbtn svg { width: 18px; height: 18px; display: block; }
  .lpf-root[data-theme="dark"] .lpf-searchbtn { color: #fff; }
  /* Both toggle states and their glass overlays share the same circular silhouette. */
  .lpf-root .lg-button.lpf-collapse {
    box-sizing: border-box; flex: none; padding: 0; aspect-ratio: 1;
    --lg-corner-shape: round;
  }
  .lpf-root .lg-button.lpf-collapse,
  .lpf-root .lg-button.lpf-collapse::before,
  .lpf-root .lg-button.lpf-collapse::after {
    border-radius: 50% !important;
    corner-shape: round !important;
  }
@media (max-width: 1000px) {
  .lpf-root { display: none !important; }
  html.home-v2 .lpf-root { display: block !important; }
  html[data-glass-nav] { --sidebar-w: 0px !important; }
  html[data-glass-nav] body { padding-left: 0 !important; }
  html.home-v2 .lpf-setfab { top: auto; bottom: 96px; right: 24px; }
}

.lpf-root.is-animating .lg-glass.lpf-panel {
  --lg-rim: none !important;
  --lg-blur: 18px;
  backdrop-filter: blur(18px) saturate(1.6) !important;
  -webkit-backdrop-filter: blur(18px) saturate(1.6) !important;
}

@media (min-width: 1001px) {
  .lpf-root .lpf-panel {
    max-height: calc(100vh - 104px);
    transition: width .34s cubic-bezier(.2,.8,.2,1);
  }
  .lpf-root[data-expanded="true"] .lpf-panel {
    box-shadow: inset 0 0 0 1px rgba(255,255,255,.32), 0 8px 30px -12px rgba(0,0,0,.22);
  }
  .lpf-head { flex: none; }
  .lpf-root[data-expanded] .lpf-scroll { min-height: 0; overflow: hidden auto; scrollbar-width: thin; }
  .lpf-scroll nav { flex: none; }
  .lpf-row:focus-visible { outline: 2px solid currentColor; outline-offset: -3px; }
  .lpf-root .lpf-fly { max-height: calc(100vh - 32px); overflow-y: auto; }
  .lpf-root nav > .lpf-pill--cursor { top: 0; transition-duration: .16s; }
  html[data-glass-nav] .update-note { left: auto; right: 24px; bottom: 24px; width: 254px; padding: 10px 14px; }
  html[data-glass-nav] .update-note__title { margin: 2px 0 8px; }
  html.home-v2[data-glass-nav] .pv-head { padding-right: 64px; }
  html.home-v2[data-glass-nav] body.homepage { padding-left: 96px; }
}
@media (prefers-reduced-motion: reduce) {
  .lpf-root, .lpf-root *, html.home-v2[data-glass-nav] body.homepage {
    transition: none !important;
    animation: none !important;
  }
}
`;