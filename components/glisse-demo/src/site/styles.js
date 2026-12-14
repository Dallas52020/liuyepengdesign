export const CSS = `
/* 液态玻璃设置面板（Glisse） */
.sg-root{position:absolute;inset:0;display:flex;padding:12px;box-sizing:border-box;pointer-events:none;--lg-fill:var(--red,#E83E25);--lg-accent:var(--red,#E83E25);--lg-on:var(--red,#E83E25);--lg-tint:rgba(255,255,255,.34)}
.sg-panel{position:relative;flex:1 1 auto;min-width:0;display:flex;flex-direction:column;overflow:hidden;pointer-events:auto;color:var(--ink,#141414);font-family:inherit}
.sg-panel *{box-sizing:border-box}
.sg-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:20px 20px 14px;flex:0 0 auto}
.sg-title{font-weight:700;font-size:17px;letter-spacing:.04em;margin:0}
.sg-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:2px 20px 24px;scrollbar-width:thin}
.sg-body::-webkit-scrollbar{width:6px}
.sg-body::-webkit-scrollbar-thumb{background:rgba(16,16,16,.16);border-radius:3px}
.sg-sec+.sg-sec{margin-top:22px;padding-top:20px;border-top:1px solid rgba(16,16,16,.09)}
.sg-sec-title{font-size:10.5px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;margin:0 0 12px;color:var(--ink-2,#6b6b6b)}
.sg-row{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:34px}
.sg-row+.sg-row{margin-top:12px}
.sg-row.is-stack{display:block}
.sg-lb{font-size:13px;line-height:1.4}
.sg-val{font-size:12px;font-variant-numeric:tabular-nums;color:var(--ink-2,#6b6b6b)}
.sg-hint{margin:10px 0 0;font-size:11px;line-height:1.6;color:var(--ink-2,#6b6b6b)}
.sg-entry{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:11px 12px;border-radius:12px;border:0;background:transparent;color:inherit;font:inherit;font-size:13px;cursor:pointer;text-align:left;transition:background .18s ease}
.sg-entry:hover{background:rgba(255,255,255,.42)}
.sg-entry svg{opacity:.5}
/* 背景预设缩略 */
.sg-rail{display:grid;grid-template-columns:repeat(4,1fr);gap:9px;margin-top:2px}
.sg-chip{display:flex;flex-direction:column;gap:6px;align-items:stretch;padding:0;border:0;background:none;cursor:pointer;font:inherit}
.sg-swatch{display:block;width:100%;aspect-ratio:1/1;border-radius:11px;box-shadow:inset 0 0 0 1px rgba(16,16,16,.10);transition:box-shadow .2s ease,transform .2s ease}
.sg-chip:active .sg-swatch{transform:scale(.97)}
.sg-chip.is-on .sg-swatch{box-shadow:0 0 0 1.5px var(--red,#D2352C),inset 0 0 0 1px rgba(255,255,255,.6)}
.sg-chip-lb{font-size:10.5px;letter-spacing:.02em;color:var(--ink-2,#6b6b6b);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sg-chip.is-on .sg-chip-lb{color:var(--ink,#141414)}
.sg-actions{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px}
/* 二级页 */
.sg-sub{display:flex;flex-direction:column;gap:14px}
.sg-back{display:inline-flex;align-items:center;gap:7px;padding:4px 0;border:0;background:none;color:var(--ink-2,#6b6b6b);font:inherit;font-size:12.5px;cursor:pointer}
.sg-back:hover{color:var(--ink,#141414)}
.sg-input{width:100%;padding:11px 13px;border-radius:12px;border:1px solid rgba(16,16,16,.14);background:rgba(255,255,255,.62);color:inherit;font:inherit;font-size:13px;outline:none;transition:border-color .2s ease,box-shadow .2s ease}
.sg-input:focus{border-color:rgba(210,53,44,.5);box-shadow:0 0 0 3px rgba(210,53,44,.10)}
.sg-area{min-height:112px;resize:vertical;line-height:1.65}
.sg-err{margin:0;font-size:12px;color:var(--red,#D2352C)}
.sg-ok{margin:0;font-size:12px;color:#2f7d4f}
.sg-log{display:flex;flex-direction:column;gap:18px}
.sg-log-item{border-top:1px solid rgba(16,16,16,.09);padding-top:13px}
.sg-log-head{display:flex;align-items:center;gap:8px;font-size:11.5px;color:var(--ink-2,#6b6b6b)}
.sg-log-ver{font-weight:600;color:var(--ink,#141414);font-variant-numeric:tabular-nums}
.sg-log-tag{padding:1px 6px;border-radius:999px;background:var(--red,#D2352C);color:#fff;font-size:10px;line-height:1.6}
.sg-log-date{margin-left:auto}
.sg-log-title{margin:7px 0 0;font-size:12.5px;font-weight:600}
.sg-log-items{margin:8px 0 0;padding-left:16px;font-size:12px;line-height:1.75;color:var(--ink-2,#6b6b6b)}
/* 深色 */
.sg-root[data-theme="dark"] .sg-sec+.sg-sec,.sg-root[data-theme="dark"] .sg-log-item{border-color:rgba(255,255,255,.12)}
.sg-root[data-theme="dark"] .sg-entry:hover{background:rgba(255,255,255,.10)}
.sg-root[data-theme="dark"] .sg-swatch{box-shadow:inset 0 0 0 1px rgba(255,255,255,.16)}
.sg-root[data-theme="dark"] .sg-input{border-color:rgba(255,255,255,.18);background:rgba(255,255,255,.08)}
.sg-root[data-theme="dark"] .sg-panel{color:#fff}
.sg-root[data-theme="dark"] .sg-lb{color:#fff}
.sg-root[data-theme="dark"] .sg-val,.sg-root[data-theme="dark"] .sg-hint,.sg-root[data-theme="dark"] .sg-sec-title,.sg-root[data-theme="dark"] .sg-chip-lb,.sg-root[data-theme="dark"] .sg-log-head,.sg-root[data-theme="dark"] .sg-log-items{color:rgba(255,255,255,.72)}
.sg-root[data-theme="dark"] .sg-body::-webkit-scrollbar-thumb{background:rgba(255,255,255,.22)}
/* 面板本体透明，玻璃交给 Glisse */
html[data-settings-glass] .settings-panel{background:transparent!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;border-left:0!important;box-shadow:none!important;width:min(404px,calc(100vw - 84px))}
html[data-settings-glass] .settings-panel>.settings-head,
html[data-settings-glass] .settings-panel>.settings-body,
html[data-settings-glass] .settings-panel>.settings-gate,
html[data-settings-glass] .settings-panel>.settings-fb,
html[data-settings-glass] .settings-panel>.settings-cl,
html[data-settings-glass] .settings-panel>.settings-dev{display:none!important}

/* 分段按钮与镜片共用同一宽度，随设置面板而非整页缩放。 */
.sg-sec{container-type:inline-size}
.sg-sec .lg-segmented{--lg-tab-width:calc(100cqi / var(--lg-tabs));--lg-tab-height:40px;display:flex}
.sg-panel .sg-head{padding:10px 14px 10px 20px;border-bottom:1px solid #8883}
.sg-head .lg-button{min-width:42px;min-height:42px}
.sg-panel .sg-body{padding:16px 18px 24px}
.sg-panel .sg-sec+.sg-sec{margin-top:16px;padding-top:16px}
.sg-panel .sg-sec-title{font-size:13px;letter-spacing:.03em;margin-bottom:9px;color:inherit}
.sg-panel .sg-swatch{aspect-ratio:1.6;position:relative}
.sg-panel .sg-chip-lb{font-size:12px}
.sg-panel .sg-rail{gap:11px 10px}
.sg-panel .sg-chip.is-on .sg-swatch{outline:2px solid var(--red,#D2352C);outline-offset:1px}
.sg-chip.is-applied .sg-swatch::after{content:"✓";position:absolute;right:4px;bottom:4px;background:#252525;color:white;border-radius:50%;font:12px/18px system-ui;width:18px}
.sg-panel .sg-entry,.sg-panel .sg-back{min-height:44px;font-size:14px}
.sg-panel .sg-row{min-height:42px}
.sg-panel .sg-actions{min-height:44px;margin-top:8px}
.sg-apply{border:0;border-radius:24px;padding:0 16px;min-height:40px;background:var(--sg-text);color:var(--sg-bg);font:inherit;font-size:13px;cursor:pointer}
.sg-apply:disabled{background:#8882;color:inherit;cursor:default}
.sg-panel :focus-visible{outline:2px solid currentColor;outline-offset:2px}
.sg-root{--sg-bg:#fafafa;--sg-text:#171717}
.sg-root[data-theme="dark"]{--sg-bg:#202023;--sg-text:#fafafa}
html[data-settings-glass] .settings-panel .sg-root .sg-panel{
  background:color-mix(in srgb,var(--sg-bg) calc(78% + 20% * var(--card-alpha,.55)),transparent)!important;
  color:var(--sg-text);box-shadow:0 12px 36px -16px #0005,inset 0 0 0 1px #ffffff38;
}
html.m-bottom-nav:has(#settingsPanel.is-open) .m-setfab{visibility:hidden}
html.m-bottom-nav #settingsPanel{
  bottom:calc(88px + env(safe-area-inset-bottom))!important;
  height:min(700px,calc(100dvh - 104px - env(safe-area-inset-top) - env(safe-area-inset-bottom)))!important;
}
@media(max-width:600px){
  .sg-panel .sg-input{font-size:16px}
  .sg-panel .sg-body{padding-inline:16px}
  .sg-panel .sg-sec+.sg-sec{margin-top:14px;padding-top:14px}
  html[data-settings-glass]:not(.m-bottom-nav) #settingsPanel{width:100%}
}
@media(prefers-reduced-motion:reduce){
  html #settingsPanel,.sg-panel *{transition:none!important;animation:none!important}
}
`;
