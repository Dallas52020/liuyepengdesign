/* 手机端底部导航外壳：分类页/作品页/联系页共用
   1) 按 localStorage(lpf.navbottom) 或 ?nav=bottom|side 决定是否启用
   2) 注入搜索圆钮与底部导航容器（与首页同一套结构）
   3) 加载 React 版底部导航 js/tabbar.js
*/
(function () {
  var SHELL_V = 1;
  var TABBAR_V = 20;
  var root = "";
  try {
    if (/\/category\//.test(location.pathname) || /\/project\//.test(location.pathname)) root = "../";
  } catch (e) {}

  var enabled = false;
  try {
    var q = location.search || "";
    if (q.indexOf("nav=bottom") >= 0) { localStorage.setItem("lpf.navbottom", "1"); }
    if (q.indexOf("nav=side") >= 0) { localStorage.removeItem("lpf.navbottom"); }
    enabled = localStorage.getItem("lpf.navbottom") === "1";
  } catch (e) {}
  if (!enabled) return;
  document.documentElement.classList.add("m-bottom-nav");

  var SEARCH_HTML =
    '<div class="m-search" id="mSearch" data-open="false">' +
    '<span class="m-search__lens" aria-hidden="true"></span>' +
    '<button type="button" class="m-search__btn" id="mSearchBtn" aria-label="搜索作品" aria-expanded="false">' +
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.4"/><path d="m15.8 15.8 4 4"/></svg>' +
    '</button>' +
    '<div class="m-search__panel">' +
    '<span class="m-search__ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.4"/><path d="m15.8 15.8 4 4"/></svg></span>' +
    '<input class="m-search__input" id="mSearchInput" type="search" inputmode="search" placeholder="搜索作品" aria-label="搜索作品" autocomplete="off">' +
    '<button type="button" class="m-search__close" id="mSearchClose" aria-label="收起搜索">' +
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>' +
    '</button></div></div>';

  function wireSearch() {
    var box = document.getElementById("mSearch");
    if (!box || box.dataset.wired === "1") return;
    box.dataset.wired = "1";
    var btn = document.getElementById("mSearchBtn");
    var input = document.getElementById("mSearchInput");
    var close = document.getElementById("mSearchClose");
    function open() {
      box.classList.add("is-open");
      box.setAttribute("data-open", "true");
      if (btn) btn.setAttribute("aria-expanded", "true");
      setTimeout(function () { if (input) input.focus(); }, 260);
    }
    function shut() {
      box.classList.remove("is-open");
      box.setAttribute("data-open", "false");
      if (btn) btn.setAttribute("aria-expanded", "false");
      if (input) input.value = "";
    }
    if (btn) btn.addEventListener("click", open);
    if (close) close.addEventListener("click", shut);
    document.addEventListener("pointerdown", function (e) {
      if (!box.classList.contains("is-open")) return;
      if (box.contains(e.target)) return;
      shut();
    }, true);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && box.classList.contains("is-open")) shut();
    });
  }

  function inject() {
    var body = document.body;
    if (!body) return;
    if (!document.getElementById("mSearch") && !document.querySelector(".m-search")) {
      body.insertAdjacentHTML("beforeend", SEARCH_HTML);
    }
    if (!document.getElementById("mBotnav")) {
      body.insertAdjacentHTML("beforeend", '<nav class="m-botnav" id="mBotnav" aria-label="主导航"></nav>');
    }
    wireSearch();
    if (!document.getElementById("mShellTabbar")) {
      var sc = document.createElement("script");
      sc.id = "mShellTabbar";
      sc.src = root + "js/tabbar.js?v=" + TABBAR_V;
      document.body.appendChild(sc);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", inject);
  } else {
    inject();
  }
})();
