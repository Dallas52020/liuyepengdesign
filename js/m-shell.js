/* 手机端底部导航外壳：分类页/作品页/联系页共用
   1) 按 localStorage(lpf.navbottom) 或 ?nav=bottom|side 决定是否启用
   2) 注入搜索圆钮与底部导航容器（与首页同一套结构）
   3) 加载 React 版底部导航 js/tabbar.js
*/
(function () {
  var SHELL_V = 2;
  var TABBAR_V = document.currentScript && new URL(document.currentScript.src).searchParams.get('v') || 21;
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
  // Contact uses tabs on phones without changing preferences on other pages.
  if (document.documentElement.hasAttribute('data-phone-tabs')) enabled = true;
  if (!enabled) return;
  var narrow = window.matchMedia("(max-width: 1000px)");
  function syncLayout() {
    document.documentElement.classList.toggle("m-bottom-nav", narrow.matches);
    if (narrow.matches && window.__lpfTabBarBoot) window.__lpfTabBarBoot();
    if (!narrow.matches) {
      var dialog = document.querySelector(".ms-dialog[open]");
      if (dialog) dialog.querySelector("#mSearchClose").click();
    }
  }
  narrow.addEventListener("change", syncLayout);
  syncLayout();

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
    if (!box || box.dataset.wired) return;
    box.dataset.wired = "1";
    var btn = document.getElementById("mSearchBtn");
    var input = document.getElementById("mSearchInput");
    var close = document.getElementById("mSearchClose");
    var dialog = document.createElement("dialog");
    dialog.className = "ms-dialog";
    dialog.setAttribute("aria-label", "搜索作品");
    dialog.innerHTML = '<section class="ms-sheet" id="msSheet"><div role="status" aria-live="polite"></div><div class="ms-list"></div></section>';
    box.after(dialog);
    var sheet = dialog.querySelector("section");
    var status = sheet.firstElementChild;
    var list = sheet.lastElementChild;
    var clear = document.createElement("button");
    clear.type = "button";
    clear.className = "ms-clear";
    clear.setAttribute("aria-label", "清空关键词");
    clear.textContent = "×";
    close.before(clear);
    close.textContent = "取消";
    input.placeholder = "作品名、地点或分类";
    input.setAttribute("aria-controls", "msSheet");
    btn.setAttribute("aria-haspopup", "dialog");

    function normalize(text) {
      return text.normalize("NFKC").trim().toLowerCase();
    }
    var works = (window.SITE_WORKS || []).filter(function (w) { return w.slug; }).map(function (w) {
      var cat = (window.SITE_CAT || {})[w.cat] || {};
      var title = [w.title, w.mainTitle, w.subTitle].filter(Boolean).join(" ");
      return {
        slug: w.slug, name: w.title || w.mainTitle,
        meta: [cat.label, w.loc].filter(Boolean).join(" · "),
        titles: normalize(title),
        hay: normalize([title, w.loc, cat.title, cat.label, cat.en].concat(w.tags || []).join(" "))
      };
    });

    function append(tag, text, parent) {
      var node = document.createElement(tag);
      node.textContent = text;
      (parent || list).appendChild(node);
      return node;
    }
    function render() {
      var key = normalize(input.value);
      var terms = key.split(/\s+/);
      var hits = key ? works.filter(function (w) {
        return terms.every(function (t) { return w.hay.includes(t); });
      }).sort(function (a,b) {
        return Number(b.titles.includes(key)) - Number(a.titles.includes(key));
      }) : [];
      clear.hidden = !input.value;
      list.replaceChildren();
      sheet.scrollTop = 0;
      if (!hits.length) {
        status.textContent = key ? "没有找到相关作品" : "试试这些关键词";
        if (key) append("p", "换个作品名、地点或分类试试。");
        ["建筑", "展示", "研究", "机器人"].forEach(function (word) {
          if (!works.some(function (w) { return w.hay.includes(word); })) return;
          append("button", word).onclick = function () {
            input.value = word;
            render();
            input.focus();
          };
        });
        return;
      }
      status.textContent = "找到 " + hits.length + " 件作品";
      hits.forEach(function (w) {
        var link = append("a", "");
        link.href = root + "project/" + w.slug + ".html";
        append("span", w.name, link);
        if (w.meta) append("small", w.meta, link);
      });
    }

    var viewport = window.visualViewport || window;
    function fit() {
      dialog.style.height = (viewport.height || window.innerHeight) + "px";
      dialog.style.top = (viewport.offsetTop || 0) + "px";
    }
    function shut() {
      if (!dialog.open) return;
      viewport.removeEventListener("resize", fit);
      viewport.removeEventListener("scroll", fit);
      dialog.close();
      dialog.before(box);
      box.classList.remove("is-open");
      box.dataset.open = "false";
      btn.setAttribute("aria-expanded", "false");
      input.value = "";
      list.replaceChildren();
      btn.focus({preventScroll:true});
    }
    btn.onclick = function () {
      dialog.prepend(box);
      box.classList.add("is-open");
      box.dataset.open = "true";
      btn.setAttribute("aria-expanded", "true");
      render();
      fit();
      viewport.addEventListener("resize", fit);
      viewport.addEventListener("scroll", fit);
      dialog.showModal();
      input.focus({preventScroll:true});
    };
    close.onclick = shut;
    dialog.oncancel = function (e) { e.preventDefault(); shut(); };
    dialog.onclick = function (e) { if (e.target === dialog) shut(); };
    clear.onclick = function () { input.value = ""; render(); input.focus(); };
    input.oninput = function (e) { if (!e.isComposing) render(); };
    input.oncompositionend = render;
    input.onkeydown = function (e) {
      if (e.isComposing || e.keyCode === 229) return;
      var first = list.querySelector("a");
      if (e.key === "Escape") { e.preventDefault(); shut(); }
      if (e.key === "ArrowDown" && first) { e.preventDefault(); first.focus(); }
      if (e.key === "Enter") {
        e.preventDefault();
        if (first) first.click();
      }
    };
    window.addEventListener("pagehide", shut);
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
