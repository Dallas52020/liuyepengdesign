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
/* 文字不从左右被裁出来：宽度补完前保持透明并上移 7px，
   等面板全宽后再从上往下逐行滑入，避免 ellipsis 逐字裁切的观感。 */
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
  transition-delay: .46s;
}
.lpf-root[data-expanded="true"] .lpf-group-title { transition-delay: .46s; }
.lpf-root[data-expanded="true"] .lpf-list > li:nth-child(1) .lpf-label,
.lpf-root[data-expanded="true"] .lpf-list > li:nth-child(1) .lpf-count { transition-delay: 0.46s; }
.lpf-root[data-expanded="true"] .lpf-list > li:nth-child(2) .lpf-label,
.lpf-root[data-expanded="true"] .lpf-list > li:nth-child(2) .lpf-count { transition-delay: 0.488s; }
.lpf-root[data-expanded="true"] .lpf-list > li:nth-child(3) .lpf-label,
.lpf-root[data-expanded="true"] .lpf-list > li:nth-child(3) .lpf-count { transition-delay: 0.516s; }
.lpf-root[data-expanded="true"] .lpf-list > li:nth-child(4) .lpf-label,
.lpf-root[data-expanded="true"] .lpf-list > li:nth-child(4) .lpf-count { transition-delay: 0.544s; }
.lpf-root[data-expanded="true"] .lpf-list > li:nth-child(5) .lpf-label,
.lpf-root[data-expanded="true"] .lpf-list > li:nth-child(5) .lpf-count { transition-delay: 0.572s; }
.lpf-root[data-expanded="true"] .lpf-list > li:nth-child(6) .lpf-label,
.lpf-root[data-expanded="true"] .lpf-list > li:nth-child(6) .lpf-count { transition-delay: 0.6s; }
.lpf-root[data-expanded="true"] .lpf-list > li:nth-child(7) .lpf-label,
.lpf-root[data-expanded="true"] .lpf-list > li:nth-child(7) .lpf-count { transition-delay: 0.628s; }
.lpf-root[data-expanded="true"] .lpf-list > li:nth-child(8) .lpf-label,
.lpf-root[data-expanded="true"] .lpf-list > li:nth-child(8) .lpf-count { transition-delay: 0.656s; }
.lpf-root[data-expanded="true"] .lpf-list > li:nth-child(9) .lpf-label,
.lpf-root[data-expanded="true"] .lpf-list > li:nth-child(9) .lpf-count { transition-delay: 0.684s; }
.lpf-root[data-expanded="true"] .lpf-list > li:nth-child(10) .lpf-label,
.lpf-root[data-expanded="true"] .lpf-list > li:nth-child(10) .lpf-count { transition-delay: 0.712s; }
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
  .lpf-searchbox {
    position: absolute;
    pointer-events: auto;
    left: 12px;
    bottom: calc(100% + 24px);
    transition: width .46s cubic-bezier(.4, 0, .2, 1);
  }
  .lpf-searchfield { display: block; width: 100%; }
  .lpf-searchfield .lg-input { border-radius: 999px !important; }
  .lpf-searchfield .lpf-search { padding: 2px 6px; }
  .lpf-root .lg-glass.lpf-searchfield {
    --lg-glass: var(--lg-field-glass);
    --lg-saturate: var(--lg-field-saturate);
    --lg-gain: var(--lg-field-gain);
    --lg-rim-shine: var(--lg-field-shine);
    --lg-rim-lit: along;
    box-shadow: inset 0 4px 10px var(--lg-field-inner), 0 0 0 0.5px var(--lg-field-outline), 1.5px 0 0 -0.5px var(--lg-field-shade), -1.5px 0 0 -0.5px var(--lg-field-shade), 0 1px 3px var(--lg-drop);
  }
  .lpf-root .lpf-searchbox[data-open="false"] {
    left: 12px;
    width: 48px;
    height: 48px;
    padding: 0;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: flex-start;
  }
  .lpf-root .lpf-searchbox[data-open="true"] {
    height: 48px;
    overflow: hidden;
    display: flex;
    align-items: center;
    left: 12px;
    padding: 2px 0;
  }
  /* 收回收窄时输入区保持原样、随外框一起被裁窄，不做淡出 */
  .lpf-root .lpf-searchbox[data-closing="true"] .lpf-searchfield {
    pointer-events: none;
  }
  .lpf-root .lg-button.lpf-searchbtn {
    width: 48px;
    height: 48px;
    min-width: 48px;
    border-radius: 999px;
    color: var(--ink, #101010);
  }
  .lpf-searchbtn svg { width: 18px; height: 18px; display: block; }
  .lpf-root[data-theme="dark"] .lpf-searchbtn { color: #fff; }
  .lpf-root[data-expanded="false"] .lpf-collapse { border-radius: 999px; }
@media (max-width: 1000px) {
  .lpf-root { display: none !important; }
  html.home-v2 .lpf-root { display: block !important; }
  html[data-glass-nav] { --sidebar-w: 0px !important; }
  html[data-glass-nav] body { padding-left: 0 !important; }
  html.home-v2 .lpf-setfab { top: auto; bottom: 96px; right: 24px; }
}

.lpf-root.is-animating .lg-glass.lpf-panel,
.lpf-root.is-animating .lg-glass.lpf-searchfield {
  --lg-rim: none !important;
  --lg-blur: 18px;
  backdrop-filter: blur(18px) saturate(1.6) !important;
  -webkit-backdrop-filter: blur(18px) saturate(1.6) !important;
}
`;