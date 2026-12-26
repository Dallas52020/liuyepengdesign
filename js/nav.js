/* 静态站由访客确认发送邮件，编辑服务器使用原有反馈 API。 */
window.portfolioFeedback = {
    local: !!document.querySelector('meta[name="local-feedback"]'),
    email: 'dallasliu2000@icloud.com',
    draft: function(type, text, contact) {
        var title = {bug:'问题报告',idea:'建议',other:'其他'}[type] || '意见反馈';
        var body = text + (contact ? '\n\n联系方式：' + contact : '') + '\n\n页面：' + location.pathname;
        var link = 'mailto:' + this.email + '?subject=' + encodeURIComponent('作品集反馈 · ' + title) + '&body=' + encodeURIComponent(body);
        if (link.length > 1900) return '内容较长，请复制后发至 ' + this.email;
        location.href = link;
        return '请在邮件应用中确认发送。若未打开，请复制内容发至 ' + this.email;
    }
};
/* ============================================================
   全站导航：左侧边栏（原顶栏 + 页脚整合）
   ------------------------------------------------------------
   · 桌面：悬停 / 聚焦分类 → 右侧飞出面板列出该分类项目
   · 窄屏：侧边栏收为抽屉，分类用 ＋ 就地展开
   · BASE 由 <body data-base="../"> 决定，首页为空
   ============================================================ */
(function () {
    document.documentElement.setAttribute('data-nav', 'float');
    try { localStorage.removeItem('lpf.nav.style'); } catch (e) {}
    // iPadOS 的桌面网站模式会使用 Mac 平台标识。
    if (/iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
        document.documentElement.setAttribute('data-ipad', '');
    }
    var BASE = document.body.getAttribute('data-base') || '';
    var works = window.SITE_WORKS || [];
    var catMeta = window.SITE_CAT || {};

    // 两套导航均从公开清单取数，档案覆盖全部分类。
    if (Array.isArray(window.SITE_WORKS)) {
        document.querySelectorAll('.sb-list [data-cat] .sb-count').forEach(function (badge) {
            var item = badge.closest('[data-cat]');
            var category = item.getAttribute('data-cat');
            badge.textContent = item.getAttribute('data-nav') === 'archive'
                ? works.length : works.filter(function (w) { return w.cat === category; }).length;
        });
    }

    // 在悬浮导航读取菜单前加入快捷入口。显隐偏好不参与服务端认证。
    (function () {
        const target = document.querySelector('.sb-list [data-nav="settings"]');
        const list = target?.closest('.sb-list') || document.querySelector('.sb-list');
        if (!list || list.querySelector('[data-nav="admin"]')) return;
        const item = document.createElement('li');
        item.className = 'sb-item';
        item.dataset.nav = 'admin';
        item.innerHTML = '<a class="sb-link" title="后台管理"><span class="sb-ico" aria-hidden="true"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="8" width="14" height="10" rx="2"/><path d="M6 8V6a4 4 0 0 1 8 0v2M10 12v3"/></svg></span><span class="sb-link-txt"><span class="sb-link-lb">后台管理</span></span></a>';
        item.firstChild.href = BASE + 'admin.html';
        list.append(item);
        const style = document.createElement('style');
        style.textContent = 'html.backend-hidden .lpf-root button[aria-label="后台管理"],html.backend-hidden .lpf-list>li:has(a[title="后台管理"]),html.backend-hidden .sb-item[data-nav="admin"]{display:none!important}';
        document.head.append(style);
        function sync() {
            let on=false;
            try { on=localStorage.getItem('lpf.dev.backend')==='1'; } catch {}
            document.documentElement.classList.toggle('backend-hidden',!on);
        }
        sync();
        window.addEventListener('storage',e=>{if(e.key==='lpf.dev.backend'||!e.key)sync()});
    })();

    /* ---------- 悬浮版式：按需加载 Glisse 玻璃导航（js/nav-glass.js） ---------- */
    (function loadNavGlass() {
        var me = document.currentScript;
        var src = me ? (me.getAttribute('src') || '') : '';
        var hit = src.match(/[?&]v=([^&]+)/);
        var q = hit ? '?v=' + hit[1] : '';
        var loaded = false;
        function want() {
            return window.innerWidth > 1000 || (window.innerWidth >= 701 &&
                document.documentElement.hasAttribute('data-ipad'));
        }
        function ensure() {
            if (!want() || loaded || !document.body || window.__LPFNavGlass ||
                document.querySelector('script[data-sample-engine]')) return;
            loaded = true;
            var s = document.createElement('script');
            s.dataset.sampleEngine = '';
            function finish() { delete document.documentElement.dataset.navPending; }
            s.onerror = function () { finish(); loaded = false; s.remove(); };
            s.onload = function () {
                function ready() {
                    if (document.querySelector('.lpf-root') || !want()) return finish();
                    // The bundle ran but failed to render. Restore native links.
                    document.documentElement.removeAttribute('data-glass-nav');
                    finish();
                }
                function check() { setTimeout(ready, 1000); }
                if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', check);
                else check();
            };
            s.src = BASE + 'js/nav-glass.js' + q;
            s.defer = true;
            document.body.appendChild(s);
        }
        ensure();
        var rt = 0;
        window.addEventListener('resize', function () {
            clearTimeout(rt);
            rt = setTimeout(ensure, 180);
        });
    })();

    // Keep the legacy panel available for recovery, but never paint it during startup.
    (function loadSettingsGlass() {
        var panel = document.getElementById('settingsPanel');
        if (!panel) return;
        var script = document.createElement('script');
        var version = new URL(document.currentScript.src).search;
        var timer, finished = false;
        function reveal(fallback) {
            if (finished) return;
            finished = true;
            clearTimeout(timer);
            observer.disconnect();
            if (fallback) {
                document.documentElement.removeAttribute('data-settings-glass');
                var host = panel.querySelector('.lpf-set-root');
                if (host) host.remove();
            }
            panel.style.removeProperty('display');
            if (panel.classList.contains('is-open')) {
                var close = panel.querySelector(fallback ? '#settingsClose' : '.sg-head button');
                if (close) close.focus({preventScroll:true});
            }
        }
        function check() {
            if (panel.querySelector('.sg-panel .sg-head button')) return reveal(false);
            if (!timer && panel.classList.contains('is-open')) {
                timer = setTimeout(function () { reveal(true); }, 8000);
            }
        }
        var observer = new MutationObserver(check);
        observer.observe(panel, {childList:true, subtree:true, attributes:true, attributeFilter:['class']});
        window.__lpfLoadSettingsGlass = check;
        script.onerror = function () { reveal(true); };
        script.src = BASE + 'js/settings-glass.js' + version;
        script.fetchPriority = 'low';
        document.body.appendChild(script);
        check();
    })();

    var sidebar = document.getElementById('sidebar');
    var fly = document.getElementById('sbFlyout');
    var flyInner = document.getElementById('flyInner');
    var menuBtn = document.getElementById('sbMenuBtn');
    // 两版首页共用一个菜单入口。海报版隐藏了原本承载按钮的卡片墙。
    if (menuBtn && menuBtn.closest('#screen')) {
        var menuHome = menuBtn.parentElement;
        function syncMenuHome() {
            var target = document.documentElement.classList.contains('home-v2') ? document.body : menuHome;
            if (menuBtn.parentElement !== target) target.appendChild(menuBtn);
        }
        syncMenuHome();
        new MutationObserver(syncMenuHome).observe(document.documentElement, {attributes:true,attributeFilter:['class']});
    }
    var backdrop = document.getElementById('sbBackdrop');
    var isNarrow = function () { return window.matchMedia('(max-width: 1000px)').matches; };

    function statusBadge(status) {
        if (!status) return '';
        var label = status;
        var map = { '已建成': 'built', '建设中': 'building', '已暂停': 'paused' };
        return '<span class="status-badge status-' + (map[label] || 'unknown') + '">' + label + '</span>';
    }
    function itemsOf(catKey) {
        return works.filter(function (w) { return w.cat === catKey; });
    }

    /* ---------- 分类子项（窄屏抽屉内展开） ---------- */
    Array.prototype.forEach.call(document.querySelectorAll('.sb-cat'), function (li) {
        var key = li.getAttribute('data-cat');
        var cat = catMeta[key];
        var ul = li.querySelector('.sb-sub');
        if (!cat || !ul) return;

        ul.innerHTML = itemsOf(key).map(function (w) {
            return '<li><a href="' + BASE + 'project/' + w.slug + '.html">' +
                '<span>' + w.title + '</span>' + statusBadge(w.status) + '</a></li>';
        }).join('') + '<li><a class="sb-sub-all" href="' + BASE + 'category/' + cat.slug + '.html">' +
            '<span>查看全部 ' + cat.label + '</span><span aria-hidden="true">→</span></a></li>';

        var btn = li.querySelector('.sb-toggle');
        if (btn) {
            btn.addEventListener('click', function () {
                var open = li.classList.toggle('open');
                btn.setAttribute('aria-expanded', String(open));
            });
        }
    });

    /* ---------- 桌面：分类飞出面板 ---------- */
    var closeTimer = null;

    var FLY_MAX = 5;                 // 抽屉里最多列 5 条，其余走“全部 →”

    function renderFly(catKey) {
        var c = catMeta[catKey];
        if (!flyInner || !c) return;
        var list = itemsOf(catKey);
        var shown = list.slice(0, FLY_MAX);
        flyInner.innerHTML =
            '<div class="sb-flyout-head">' +
            '<span class="sb-flyout-no">' + c.no + '</span>' +
            '<span class="sb-flyout-title">' + c.title + '</span>' +
            '<a class="sb-flyout-all" href="' + BASE + 'category/' + c.slug + '.html">全部 →</a>' +
            '</div>' + (shown.length ? shown.map(function (w) {
                return '<a class="sb-flyout-item" href="' + BASE + 'project/' + w.slug + '.html">' +
                    '<span class="t">' + w.title + '</span>' +
                    '<span class="b">' + statusBadge(w.status) + '</span>' +
                    '<span class="m">' + (w.loc || '') + '</span></a>';
            }).join('') : '<p class="sb-flyout-empty">暂无项目</p>');
    }

    function openFly(catKey, anchor) {
        if (!fly || isNarrow()) return;
        clearTimeout(closeTimer);
        renderFly(catKey);
        var r = anchor.getBoundingClientRect();
        // 间距由内向外递减：板块与抽屉之间最宽，抽屉与条目之间次之，条目之间最窄
        var left = sidebar ? sidebar.getBoundingClientRect().right + 18 : r.right + 18;
        fly.style.left = left + 'px';
        fly.style.top = '0px';                       // 先放置，再按高度修正
        var h = fly.offsetHeight || 240;
        // 抽屉垂直居中于被悬停的板块，让板块成为这组元素的中心
        var center = r.top + r.height / 2;
        var top = Math.max(14, Math.min(center - h / 2, window.innerHeight - h - 14));
        fly.style.top = top + 'px';
        fly.classList.add('open');
        asciiRevealFly();
        Array.prototype.forEach.call(document.querySelectorAll('.sb-cat'), function (li) {
            li.classList.toggle('fly-active', li.getAttribute('data-cat') === catKey);
        });
    }
    function closeFly() {
        if (!fly) return;
        fly.classList.remove('open');
        Array.prototype.forEach.call(document.querySelectorAll('.sb-cat'), function (li) {
            li.classList.remove('fly-active');
        });
    }
    /* 统一收起的定时器：每次都用同一把手柄先清再设，
       否则多个 mouseleave 各自赋值会互相覆盖，早先那支定时器清不掉，鼠标刚进抽屉就被它收回去。 */
    function scheduleClose() {
        clearTimeout(closeTimer);
        closeTimer = setTimeout(closeFly, 200);
    }

    Array.prototype.forEach.call(document.querySelectorAll('.sb-cat'), function (li) {
        var key = li.getAttribute('data-cat');
        var item = li.querySelector('.sb-item');
        if (!item) return;
        item.addEventListener('mouseenter', function () { clearTimeout(closeTimer); openFly(key, item); });
        item.addEventListener('focusin', function () { openFly(key, item); });
        item.addEventListener('mouseleave', function () { scheduleClose(); });
    });
    if (fly) {
        fly.addEventListener('mouseenter', function () { clearTimeout(closeTimer); });
        fly.addEventListener('mouseleave', function () { scheduleClose(); });
    }
    if (sidebar) sidebar.addEventListener('mouseleave', function () { scheduleClose(); });
    window.addEventListener('scroll', function () { if (fly && fly.classList.contains('open')) closeFly(); }, { passive: true });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeFly(); });

    /* ---------- 窄屏抽屉 ---------- */
    function setDrawer(open) {
        if (!sidebar) return;
        sidebar.classList.toggle('open', open);
        if (menuBtn) {
            menuBtn.classList.toggle('open', open);
            menuBtn.setAttribute('aria-expanded', String(open));
            menuBtn.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
        }
        if (backdrop) backdrop.classList.toggle('open', open);
        document.body.classList.toggle('sb-open', open);
    }
    if (menuBtn) menuBtn.addEventListener('click', function () {
        setDrawer(!(sidebar && sidebar.classList.contains('open')));
    });
    if (backdrop) backdrop.addEventListener('click', function () { setDrawer(false); });
    if (sidebar) {
        sidebar.addEventListener('click', function (e) {
            if (isNarrow() && e.target.closest('a')) setDrawer(false);
        });
    }
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && sidebar && sidebar.classList.contains('open')) setDrawer(false);
    });
    window.addEventListener('resize', function () {
        if (!isNarrow()) { setDrawer(false); closeFly(); }
    });

    /* ---------- 当前页面高亮 ----------
       高亮键优先取 body 的 data-cat，其次取 data-nav（首页 / 关于 / 档案等
       非分类页用它标识）；侧栏各项也同时匹配 data-cat 与 data-nav，
       因此「关于」页（body data-nav="about"）能正确点亮对应的导航项。 */
    var activeKey = document.body.getAttribute('data-cat') ||
        document.body.getAttribute('data-nav') || '';
    if (!activeKey) {
        var m = location.pathname.match(/category\/([A-Za-z0-9-]+)\.html/);
        if (m) {
            Object.keys(catMeta).forEach(function (k) { if (catMeta[k].slug === m[1]) activeKey = k; });
        }
    }
    Array.prototype.forEach.call(document.querySelectorAll('.sb-item'), function (item) {
        var parent = item.closest ? item.closest('.sb-cat') : null;
        var key = item.getAttribute('data-cat') || item.getAttribute('data-nav') ||
            (parent ? parent.getAttribute('data-cat') : '');
        var isHome = document.body.classList.contains('homepage');
        if (key && key === activeKey) item.classList.add('is-active');
        else if (!activeKey && isHome && item.getAttribute('data-nav') === 'home') item.classList.add('is-active');
    });


    /* ---------- 桌面端：展开 / 收起两档 ----------
       收起后只留图标（78px），状态记在 localStorage，刷新与跳页都保持。 */
    var COL_KEY = 'lpf.sb.collapsed';
    var colBtn = document.getElementById('sbCollapse');
    var tip = null;
    var tipTimer = null;

    function collapsedNow() { return document.documentElement.classList.contains('sb-collapsed'); }

    var swapTimer = null;
    // 展开时让侧栏文字从左到右「解码」出现：先用 ASCII 字符占位，再逐个还原成本字
    var swapExpanded = false;
    var ASCII_GLYPHS = '.:-=+*#%@';
    function asciiReveal(el, dur, delay) {
        if (!el || !el.textContent || !el.textContent.trim()) return;
        var orig = el.textContent;
        var originalHTML = el.innerHTML;
        var total = orig.length;
        var start = null;
        // 先把整串换成占位字符（同步执行）：这样元素第一次可见时就已经是「待解码」状态，
        // 不会先闪一下完整中文、再开始解码。
        var init = '';
        for (var k0 = 0; k0 < total; k0++) {
            var ch0 = orig.charAt(k0);
            if (ch0 === ' ' || ch0 === '\n' || ch0 === '\r' || ch0 === '\u00a0') { init += ch0; continue; }
            init += ASCII_GLYPHS.charAt((Math.random() * ASCII_GLYPHS.length) | 0);
        }
        el.textContent = init;
        function frame(ts) {
            if (start === null) start = ts;
            var p = (ts - start - delay) / dur;
            if (p < 0) { requestAnimationFrame(frame); return; }
            if (p > 1) p = 1;
            var reveal = Math.floor(p * total);
            var out = '';
            for (var i = 0; i < total; i++) {
                var ch = orig.charAt(i);
                if (ch === ' ' || ch === '\n' || ch === '\r' || ch === '\u00a0') { out += ch; continue; }
                out += i < reveal ? ch : ASCII_GLYPHS.charAt((Math.random() * ASCII_GLYPHS.length) | 0);
            }
            el.textContent = out;
            if (p < 1) requestAnimationFrame(frame);
            else el.innerHTML = originalHTML;
        }
        requestAnimationFrame(frame);
    }
    function asciiRevealSidebar() {
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        var els = [];
        var sels = [
            '.sb-brand-txt .brand-name',
            '.sb-brand-txt .brand-en',
            '.sb-brand-txt .brand-ver',
            '.sb-collapse-txt',
            '.sb-link-lb',
            '.sb-foot > .sb-group-title',
            '.sb-foot .sb-contact li > a',
            '.sb-foot .sb-contact li > span'
        ];
        for (var k = 0; k < sels.length; k++) {
            var found = document.querySelectorAll(sels[k]);
            for (var j = 0; j < found.length; j++) els.push(found[j]);
        }
        for (var n = 0; n < els.length; n++) asciiReveal(els[n], 460, n * 22);
    }
    /* 抽屉（分类飞出面板）打开时的解码过渡：和侧栏同一种 ASCII 出现方式，
       只解主文字（分类标题 + 项目标题），状态徽标与地点保持原样。 */
    var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function asciiRevealFly() {
        if (!fly || REDUCED) return;
        var head = fly.querySelector('.sb-flyout-title');
        if (head) asciiReveal(head, 420, 0);
        var items = fly.querySelectorAll('.sb-flyout-item .t');
        Array.prototype.forEach.call(items, function (el, i) {
            asciiReveal(el, 420, 60 + i * 45);
        });
    }

    window.__lpfAscii = { reveal: asciiReveal, run: asciiRevealSidebar };
    function endSwap() {
        clearTimeout(swapTimer);
        // 先同步把文字换成待解码的占位字符，再放开隐藏：可见的第一帧就是解码起点，
        // 不会出现「完整中文闪一下、再解码一遍」。
        if (swapExpanded) {
            swapExpanded = false;
            asciiRevealSidebar();
        }
        document.documentElement.classList.remove('sb-swapping');
    }
    function setCollapsed(on, persist, animate) {
        // 换挡期间把文字藏起来（不做淡入淡出，避免两次跳变），等宽度补间真正结束再一次性显示；
        // 以 .sidebar 的 width transitionend 为准，另留 700ms 兜底（reduced-motion / 被中断时不会卡住）。
        if (animate === false) {
            endSwap();
        } else {
            swapExpanded = !on;
            document.documentElement.classList.add('sb-swapping');
            var sb = document.querySelector('.sidebar');
            if (sb) {
                var onWidthEnd = function (e) {
                    if (e.target !== sb || e.propertyName !== 'width') return;
                    sb.removeEventListener('transitionend', onWidthEnd);
                    sb.removeEventListener('transitioncancel', onWidthEnd);
                    endSwap();
                };
                sb.addEventListener('transitionend', onWidthEnd);
                sb.addEventListener('transitioncancel', onWidthEnd);
            }
            clearTimeout(swapTimer);
            swapTimer = setTimeout(endSwap, 700);
        }
        document.documentElement.classList.toggle('sb-collapsed', !!on);
        if (colBtn) {
            var label = on ? '展开导航栏' : '收起导航栏';
            colBtn.setAttribute('aria-expanded', String(!on));
            colBtn.setAttribute('aria-label', label);
            colBtn.setAttribute('title', label);
        }
        if (on) { closeFly(); hideTip(); }
        if (persist) { try { localStorage.setItem(COL_KEY, on ? '1' : '0'); } catch (e) {} }
    }

    function tipEl() {
        if (!tip) {
            tip = document.createElement('div');
            tip.id = 'sbTip';
            tip.setAttribute('role', 'presentation');
            document.body.appendChild(tip);
        }
        return tip;
    }
    function hideTip() {
        clearTimeout(tipTimer);
        if (tip) tip.classList.remove('on');
    }
    function showTip(item) {
        var label = item.querySelector('.sb-link-lb');
        var text = label ? label.textContent : (item.getAttribute('aria-label') || '');
        text = text.replace(/\s+/g, ' ').trim();
        if (!text) return;
        var t = tipEl();
        t.textContent = text;
        t.classList.add('on');
        var r = item.getBoundingClientRect();
        t.style.left = (r.right + 14) + 'px';
        t.style.top = Math.max(8, r.top + r.height / 2 - t.offsetHeight / 2) + 'px';
    }

    /* 恢复上次状态（首次访问默认展开），窄屏一律展开 */
    var savedCol = null;
    try { savedCol = localStorage.getItem(COL_KEY); } catch (e) {}
    if (!document.documentElement.classList.contains('sb-collapsed')) setCollapsed(savedCol === '1' && !isNarrow(), false, false);

    // The drawer and the wide rail share markup but keep independent open states.
    function syncBreakpoint() {
        setDrawer(false);
        closeFly();
        hideTip();
        var folded = false;
        try { folded = localStorage.getItem(COL_KEY) === '1'; } catch (e) {}
        setCollapsed(!isNarrow() && folded, false, false);
    }
    window.matchMedia('(max-width: 1000px)').addEventListener('change', syncBreakpoint);
    window.addEventListener('pageshow', function (event) {
        if (event.persisted) {
            syncBreakpoint();
            window.dispatchEvent(new Event('resize'));
        }
    });

    if (colBtn) {
        colBtn.addEventListener('click', function () {
            setCollapsed(!collapsedNow(), true);
            hideTip();
        });
        colBtn.addEventListener('mouseenter', function () {
            if (!collapsedNow() || isNarrow()) return;
            clearTimeout(tipTimer);
            showTip(colBtn);
        });
        colBtn.addEventListener('mouseleave', function () {
            tipTimer = setTimeout(hideTip, 60);
        });
    }

    Array.prototype.forEach.call(document.querySelectorAll('.sb-item'), function (item) {
        item.addEventListener('mouseenter', function () {
            if (!collapsedNow() || isNarrow()) return;
            clearTimeout(tipTimer);
            showTip(item);
        });
        item.addEventListener('mouseleave', function () {
            if (!collapsedNow()) return;
            tipTimer = setTimeout(hideTip, 60);
        });
    });
    window.addEventListener('scroll', hideTip, { passive: true });
    document.addEventListener('click', hideTip);

    
/* ---------- 侧栏作品搜索 ---------- */
(function () {
    var form = document.getElementById('sbSearchForm');
    var input = document.getElementById('sbSearchInput');
    var clearBtn = document.getElementById('sbSearchClear');
    var panel = document.getElementById('sbSearchResults');
    if (!form || !input || !panel) return;

    var inSub = /\/(category|project)\//.test(location.pathname);
    var prefix = inSub ? '../' : '';
    var cursor = -1;
    var items = [];

    function escHtml(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function escRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
    function highlight(text, q) {
        if (!q) return escHtml(text);
        try {
            return escHtml(text).replace(new RegExp('(' + escRe(q) + ')', 'ig'), '<mark>$1</mark>');
        } catch (e) { return escHtml(text); }
    }

    function collect() {
        var list = (window.SITE_WORKS || window.HOME_WORKS || []);
        var cat = window.SITE_CAT || {};
        var out = [];
        for (var i = 0; i < list.length; i++) {
            var w = list[i];
            if (!w || !w.slug) continue;
            var main = w.mainTitle || w.title || '';
            var sub = w.subTitle || '';
            var label = (cat[w.cat] && cat[w.cat].label) || w.cat || '';
            out.push({
                slug: w.slug,
                main: main,
                sub: sub,
                meta: [sub, label, w.loc].filter(Boolean).join(' · '),
                hay: [main, sub, w.title, label, w.loc, (w.tags || []).join(' ')].join(' ').toLowerCase()
            });
        }
        return out;
    }

    var all = collect();

    function render(q) {
        var key = q.trim().toLowerCase();
        cursor = -1;
        if (!key) { panel.hidden = true; panel.innerHTML = ''; items = []; clearBtn.hidden = !input.value; return; }
        var hits = [];
        for (var i = 0; i < all.length && hits.length < 8; i++) {
            if (all[i].hay.indexOf(key) !== -1) hits.push(all[i]);
        }
        items = hits;
        if (!hits.length) {
            panel.innerHTML = '<div class="sb-search-empty">没有匹配的作品</div>';
        } else {
            var html = '';
            for (var j = 0; j < hits.length; j++) {
                var h = hits[j];
                html += '<a class="sb-search-result" data-i="' + j + '" href="' + prefix + 'project/' + h.slug + '.html">'
                      + '<span class="sb-search-result-t">' + highlight(h.main, q.trim()) + '</span>'
                      + (h.meta ? '<span class="sb-search-result-m">' + escHtml(h.meta) + '</span>' : '')
                      + '</a>';
            }
            panel.innerHTML = html;
        }
        panel.hidden = false;
        clearBtn.hidden = !input.value;
    }

    function moveCursor(delta) {
        if (!items.length) return;
        var rows = panel.querySelectorAll('.sb-search-result');
        if (!rows.length) return;
        cursor = (cursor + delta + rows.length) % rows.length;
        for (var i = 0; i < rows.length; i++) rows[i].classList.toggle('is-cursor', i === cursor);
        var active = rows[cursor];
        if (active && active.scrollIntoView) active.scrollIntoView({ block: 'nearest' });
    }

    input.addEventListener('input', function () { render(input.value); });
    input.addEventListener('focus', function () { if (input.value.trim()) render(input.value); });
    input.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); moveCursor(1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); moveCursor(-1); }
        else if (e.key === 'Enter') {
            var rows = panel.querySelectorAll('.sb-search-result');
            var target = cursor >= 0 ? rows[cursor] : rows[0];
            if (target) { e.preventDefault(); location.href = target.getAttribute('href'); }
        } else if (e.key === 'Escape') {
            input.value = ''; render('');
        }
    });
    if (clearBtn) clearBtn.addEventListener('click', function () { input.value = ''; render(''); input.focus(); });
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        var rows = panel.querySelectorAll('.sb-search-result');
        if (rows[0]) location.href = rows[0].getAttribute('href');
    });
    document.addEventListener('mousedown', function (e) {
        if (!form.contains(e.target)) { panel.hidden = true; }
    });
    panel.addEventListener('mousedown', function (e) {
        if (e.target.closest && e.target.closest('.sb-search-result')) e.preventDefault();
    });
})();

/* ---------- 回到顶部 / 年份 ---------- */
/* 跨标签页同步：别的页面切换收起状态后，本页跟着切（不播换挡动画、也不再回写存储） */
window.addEventListener('storage', function (e) {
    if (e.key !== COL_KEY) return;
    setCollapsed(e.newValue === '1', false, false);
});

    var backTop = document.getElementById('backTop');
    if (backTop) {
        backTop.addEventListener('click', function () {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            if (isNarrow()) setDrawer(false);
        });
    }
    /* ---------- 辅助线状态（开关已并入开发工具轮盘） ---------- */
    (function () {
        var GUIDE_KEY = 'lpf.guides.visible';
        /* 辅助线只是开发时的视觉对齐工具：默认关闭，只有明确存过 '1' 才显示 */
        var hidden = localStorage.getItem(GUIDE_KEY) !== '1';

        /* 辅助线统一画在一个 fixed 的最顶层图层（z-index 2000）里，
           侧栏、卡片、设置面板等任何内容都盖不住它们。 */
        var guideLayer = document.getElementById('guideLayer');
        if (!guideLayer) {
            guideLayer = document.createElement('div');
            guideLayer.id = 'guideLayer';
            guideLayer.className = 'guide-layer';
            guideLayer.setAttribute('aria-hidden', 'true');
            document.body.appendChild(guideLayer);
        }
        /* ---------- 参考线图层：参考海报上的红色网格 ---------- */
        /* 从图上量出来的位置，按画框宽高归一化；0 与 1 是外框两条边 */
        var REF_V = [0, 0.0688, 0.1384, 0.2769, 0.3818, 0.6182, 0.7644, 0.9149, 1];
        var REF_H = [0, 0.382, 0.4466, 0.5126, 0.6433, 0.7374, 0.7921, 0.8834, 1];
        var REF_RATIO = 1163 / 712;
        /* H1（图框上沿）距窗口顶沿的固定距离，大鹏定 48px（对齐开发者网格 2 格） */
        var REF_TOP = 48;
        /* V1 距窗口左沿 REF_LEFT 像素：大鹏定 5 个单位 = 5 × 24px = 120px */
        var REF_LEFT = 120;
        /* V9 贴窗口右沿 REF_RIGHT 像素（= 开发者网格 2 格） */
        var REF_RIGHT = 48;
        /* H9 贴窗口底沿 REF_BOTTOM 像素（= 开发者网格 2 格） */
        var REF_BOTTOM = 48;
        var refWrap = document.createElement('div');
        refWrap.className = 'gl-ref';
        refWrap.setAttribute('aria-hidden', 'true');
        REF_V.forEach(function (f) {
            var el = document.createElement('i');
            el.className = 'v';
            /* 首末两条贴着画框内沿：末条用 right 定位，避免 1px 线宽把线推到框外 */
            if (f === 0) { el.style.left = '0'; }
            else if (f === 1) { el.style.right = '0'; }
            else { el.style.left = (f * 100) + '%'; }
            refWrap.appendChild(el);
        });
        REF_H.forEach(function (f) {
            var el = document.createElement('i');
            el.className = 'h';
            if (f === 0) { el.style.top = '0'; }
            else if (f === 1) { el.style.bottom = '0'; }
            else { el.style.top = (f * 100) + '%'; }
            refWrap.appendChild(el);
        });
        /* 每条线一个编号（V1…V9 竖线、H1…H9 横线），方便口头指定要挪哪一条 */
        REF_V.forEach(function (f, i) {
            var tag = document.createElement('span');
            tag.className = 'gl-tag v' + (i === 0 ? ' is-first' : (i === REF_V.length - 1 ? ' is-last' : ''));
            tag.textContent = 'V' + (i + 1);
            tag.style.left = (f * 100) + '%';
            refWrap.appendChild(tag);
        });
        REF_H.forEach(function (f, i) {
            var tag = document.createElement('span');
            tag.className = 'gl-tag h' + (i === 0 ? ' is-first' : (i === REF_H.length - 1 ? ' is-last' : ''));
            tag.textContent = 'H' + (i + 1);
            tag.style.top = (f * 100) + '%';
            refWrap.appendChild(tag);
        });
        guideLayer.appendChild(refWrap);
        var refOn = null;
        function paintRefLines(on) {
            if (on === refOn) return;
            refOn = on;
            refWrap.style.display = on ? 'block' : 'none';
            layoutRefLines();
        }
        function layoutRefLines() {
            if (!refOn) return;
            var side = document.querySelector('.sidebar');
            var left = side ? Math.round(side.getBoundingClientRect().right) : 0;
            var boxW = Math.max(0, window.innerWidth - left);
            var boxH = window.innerHeight;
            /* H1 贴窗口顶沿往下 REF_TOP 像素（= 开发者网格 2 格），不再垂直居中；高度按这层可用空间反算 */
            var availH = Math.max(80, boxH - REF_TOP - 24); /* 仅用于兜底高度参考 */
            var winW = window.innerWidth || boxW; /* 含滚动条，按窗口右沿算 */
            var winH = window.innerHeight || boxH;
            /* 四边各留 REF_* 像素：左右 48、上下 48；比例随窗口走，不再锁 1.633 */
            var w = Math.max(200, Math.round(winW - REF_LEFT - REF_RIGHT));
            var h = Math.max(120, Math.round(winH - REF_TOP - REF_BOTTOM));
            refWrap.style.left = Math.round(REF_LEFT) + 'px';
            refWrap.style.top = Math.round(REF_TOP) + 'px';
            refWrap.style.width = Math.round(w) + 'px';
            refWrap.style.height = Math.round(h) + 'px';
        }
        window.addEventListener('resize', layoutRefLines);
        window.addEventListener('lpf:guides', function () {
            paintRefLines(!document.body.classList.contains('guides-hidden'));
        });
        var guidePool = [];
        var guideSig = '';
        function paintCardGuides() {
            var guidesOn = !document.body.classList.contains('guides-hidden');
            var on = guidesOn && document.body.classList.contains('homepage');
            guideLayer.style.display = guidesOn ? 'block' : 'none';
            paintRefLines(guidesOn);
            if (!on) return;
            var deck = document.querySelector('body.homepage .wall--deck');
            var cards = Array.prototype.filter.call(
                document.querySelectorAll('body.homepage .wall-card'),
                function (c) { return !deck || c.getAttribute('data-center') === '1'; }
            );
            var boxes = [];
            for (var i = 0; i < cards.length; i++) {
                var card = cards[i];
                var cr = card.getBoundingClientRect();
                var thumb = card.querySelector('.work-card__thumb');
                var tr = thumb ? thumb.getBoundingClientRect() : null;
                boxes.push([
                    Math.round(cr.left) + 16,
                    Math.round(cr.top) + 16,
                    Math.round(cr.width) - 32,
                    Math.round(cr.height) - 32,
                    tr ? Math.round(tr.bottom) + 26 : -1
                ]);
            }
            var sig = JSON.stringify(boxes);
            if (sig === guideSig) return;
            guideSig = sig;
            for (var k = 0; k < boxes.length || k < guidePool.length; k++) {
                var pair = guidePool[k];
                if (!pair) {
                    pair = { box: document.createElement('div'), line: document.createElement('div') };
                    pair.box.className = 'gl gl-box';
                    pair.line.className = 'gl gl-line';
                    guideLayer.appendChild(pair.box);
                    guideLayer.appendChild(pair.line);
                    guidePool.push(pair);
                }
                var b = boxes[k];
                if (!b) {
                    pair.box.style.display = 'none';
                    pair.line.style.display = 'none';
                    continue;
                }
                pair.box.style.display = 'block';
                pair.box.style.transform = 'translate(' + b[0] + 'px,' + b[1] + 'px)';
                pair.box.style.width = Math.max(0, b[2]) + 'px';
                pair.box.style.height = Math.max(0, b[3]) + 'px';
                if (b[4] >= 0) {
                    pair.line.style.display = 'block';
                    pair.line.style.transform = 'translate(' + b[0] + 'px,' + b[4] + 'px)';
                    pair.line.style.width = Math.max(0, b[2]) + 'px';
                } else {
                    pair.line.style.display = 'none';
                }
            }
        }

        /* 页面级横向辅助线：与页头分隔线同高、从屏幕最左端到最右端。
           侧栏是 fixed 覆盖层，所以这条线单独做成 fixed 元素压在侧栏之上，
           位置按页头的实际底边实时计算，窗口尺寸变化时重算。 */
        var guideRule = document.getElementById('guideRule');
        if (!guideRule) {
            guideRule = document.createElement('div');
            guideRule.id = 'guideRule';
            guideRule.className = 'guide-rule';
            guideRule.setAttribute('aria-hidden', 'true');
            document.body.appendChild(guideRule);
        }
        /* 定位以侧栏品牌区分隔线为准：首页这边品牌块已被 alignBrandRule 对齐到页头横线，
           子页面没有页头，就直接用品牌块底边，于是所有页面都是同一条连续横线。 */
        function placeGuideRule() {
            var anchor = document.querySelector('.sb-brand') || document.querySelector('.screen-head');
            if (!anchor) return;
            var bottom = anchor.getBoundingClientRect().bottom;
            guideRule.style.top = (Math.round(bottom) - 1) + 'px';
        }
        placeGuideRule();
        window.addEventListener('resize', placeGuideRule);
        window.addEventListener('load', placeGuideRule);

        /* 卡片位置会随布局、层叠动画与悬停倾斜变化，用逐帧比对保证辅助线始终贴合 */
        var guideTick = 0;
        var guideFrame = 0;
        function guideLoop() {
            guideFrame++;
            if (guideFrame % 2 === 0) {
                placeGuideRule();
                paintCardGuides();
            }
            if (document.body.classList.contains('guides-hidden')) {
                guideTick = 0;
                return;
            }
            guideTick = requestAnimationFrame(guideLoop);
        }
        function startGuides() {
            if (guideTick) return;
            guideTick = requestAnimationFrame(guideLoop);
        }

        function applyGuides(on) {
            document.body.classList.toggle('guides-hidden', !on);
            var wheelGuideItem = document.querySelector('.dev-wheel-item[data-tool="guides"]');
            if (wheelGuideItem) wheelGuideItem.classList.toggle('is-on', on);
            placeGuideRule();
            paintCardGuides();
            if (on) startGuides();
        }
        applyGuides(!hidden);
        /* 供开发工具轮盘复用的唯一状态入口 */
        window.__lpfGuides = {
            isOn: function () { return !document.body.classList.contains('guides-hidden'); },
            set: function (on) {
                localStorage.setItem(GUIDE_KEY, on ? '1' : '0');
                applyGuides(!!on);
            }
        };
    })();

    /* ---------- 设置面板：从右侧滑出，左侧导航不动 ---------- */
    var settingsPanel = document.getElementById('settingsPanel');
    var settingsClose = document.getElementById('settingsClose');
    var settingsLink = document.querySelector('.sb-item[data-nav="settings"] .sb-link');
    function setSettings(open) {
        if (!settingsPanel) return;
        settingsPanel.classList.toggle('is-open', !!open);
        settingsPanel.setAttribute('aria-hidden', open ? 'false' : 'true');
        if (settingsLink) settingsLink.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (!open && typeof setDevMode === 'function') setDevMode(false);
        if (open) {
            var closeButton = settingsPanel.querySelector('.sg-head button') || settingsClose;
            if (closeButton && settingsPanel.offsetWidth) closeButton.focus({preventScroll:true});
        }
        if (!open) {
            var triggers = document.querySelectorAll('.m-setfab, .lpf-setbtn, .sb-item[data-nav="settings"] .sb-link');
            var trigger = Array.from(triggers).find(function (el) {
                return el.offsetWidth && getComputedStyle(el).visibility === 'visible' && !el.closest('[aria-hidden="true"]');
            });
            if (trigger) trigger.focus({ preventScroll: true });
        }
    }
    if (settingsPanel) {
        // 透明度：卡片与左侧导航栏共用一条滑块（--card-alpha / --nav-alpha 同步写入）
        // 模糊强度：五档分段（--card-blur / --nav-blur），饱和随档位一起走，关档即完全不虚化
        var GLASS_ALPHA_KEY = 'lpf.glass.alpha';
        var GLASS_BLUR_KEY = 'lpf.glass.blur';
        var BLUR_STEPS = [0, 4, 7, 10];
        var glassAlphaEl = document.getElementById('glassAlpha');
        var glassAlphaValEl = document.getElementById('glassAlphaVal');
        var glassBlurEl = document.getElementById('glassBlur');

        function applyGlassAlpha(v) {
            var n = Math.max(0, Math.min(100, Number(v)));
            if (isNaN(n)) n = 55;
            var r = document.documentElement.style;
            r.setProperty('--card-alpha', (n / 100).toFixed(2));
            r.setProperty('--nav-alpha', (n / 100).toFixed(2));
            if (glassAlphaValEl) glassAlphaValEl.textContent = Math.round(n) + '%';
            if (glassAlphaEl) glassAlphaEl.value = String(Math.round(n));
        }

        function applyGlassBlur(px) {
            var val = Number(px);
            if (isNaN(val)) val = 7;
            var idx = 0;
            var best = Infinity;
            for (var i = 0; i < BLUR_STEPS.length; i++) {
                var d = Math.abs(BLUR_STEPS[i] - val);
                if (d < best) { best = d; idx = i; }
            }
            var use = BLUR_STEPS[idx];
            var sat = (100 + 50 * (use / BLUR_STEPS[BLUR_STEPS.length - 1])).toFixed(0) + '%';
            var r = document.documentElement.style;
            r.setProperty('--card-blur', use + 'px');
            r.setProperty('--nav-blur', use + 'px');
            r.setProperty('--card-sat', sat);
            r.setProperty('--nav-sat', sat);
            if (glassBlurEl) {
                var btns = glassBlurEl.querySelectorAll('.settings-seg-btn');
                for (var b = 0; b < btns.length; b++) {
                    btns[b].classList.toggle('is-on', Number(btns[b].getAttribute('data-blur')) === use);
                }
            }
        }

        // 旧版本存过卡片/导航栏两个透明度，迁移时取其中一个继续用
        function readGlassAlpha() {
            try {
                var v = localStorage.getItem(GLASS_ALPHA_KEY);
                if (v !== null) return v;
                var old = localStorage.getItem('lpf.card.alpha') || localStorage.getItem('lpf.nav.alpha');
                return old === null ? 55 : old;
            } catch (e) { return 55; }
        }
        function readGlassBlur() {
            try {
                var v = localStorage.getItem(GLASS_BLUR_KEY);
                return v === null ? 7 : Number(v);
            } catch (e) { return 7; }
        }

        applyGlassAlpha(readGlassAlpha());
        applyGlassBlur(readGlassBlur());

        if (glassAlphaEl) {
            glassAlphaEl.addEventListener('input', function () {
                applyGlassAlpha(glassAlphaEl.value);
                try { localStorage.setItem(GLASS_ALPHA_KEY, String(glassAlphaEl.value)); } catch (e) { }
            });
        }
        if (glassBlurEl) {
            glassBlurEl.addEventListener('click', function (ev) {
                var btn = ev.target.closest ? ev.target.closest('.settings-seg-btn') : null;
                if (!btn) return;
                var px = Number(btn.getAttribute('data-blur'));
                applyGlassBlur(px);
                try { localStorage.setItem(GLASS_BLUR_KEY, String(px)); } catch (e) { }
            });
        }

        /* 开发者模式：设置面板内切到开发者入口列表，可返回设置主视图 */
        var settingsBody = settingsPanel.querySelector('.settings-body');
        var settingsDev = document.getElementById('settingsDev');
        var settingsGate = document.getElementById('settingsGate');
        var gateForm = document.getElementById('gateForm');
        var gateInput = document.getElementById('gateInput');
        var gateError = document.getElementById('gateError');
        var gateBack = document.getElementById('gateBack');
        var devModeEntry = document.getElementById('devModeEntry');
        var devBack = document.getElementById('devBack');
        var DEV_PASS_KEY = 'lpf.dev.pass';
        function setDevMode(on) {
            if (!settingsBody || !settingsDev) return;
            settingsBody.hidden = !!on;
            settingsDev.hidden = !on;
            if (!on && settingsGate) settingsGate.hidden = true;
        }
        /* 密码闸：先出输入框，密码正确才进开发者视图（初始密码 0000，可被本地改写） */
        function showGate(on) {
            if (!settingsGate) return;
            settingsBody.hidden = !!on;
            settingsGate.hidden = !on;
            if (on) {
                if (gateInput) gateInput.value = '';
                if (gateError) gateError.hidden = true;
                if (gateInput) gateInput.focus();
            } else {
                settingsGate.hidden = true;
                if (devModeEntry) devModeEntry.focus();
            }
        }
        function devPassword() {
            try {
                var saved = localStorage.getItem(DEV_PASS_KEY);
                return saved ? saved : '0000';
            } catch (e) {
                return '0000';
            }
        }
        if (devModeEntry) {
            devModeEntry.addEventListener('click', function () {
                showGate(true);
            });
        }
        if (gateForm) {
            gateForm.addEventListener('submit', function (e) {
                e.preventDefault();
                var val = gateInput ? gateInput.value.trim() : '';
                if (val && val === devPassword()) {
                    if (gateError) gateError.hidden = true;
                    if (gateInput) gateInput.value = '';
                    settingsGate.hidden = true;
                    setDevMode(true);
                    if (settingsClose) settingsClose.focus();
                } else {
                    if (gateError) gateError.hidden = false;
                    if (gateInput) {
                        gateInput.select();
                    }
                }
            });
        }
        if (gateBack) gateBack.addEventListener('click', function () { showGate(false); });

        /* 首页版本：设置 → 首页 → 版本，两版之间来回切，只记本机 */
        (function () {
            var group = document.getElementById('homeVer');
            if (!group) return;
            var KEY = 'lpf.home.version';
            var btns = group.querySelectorAll('.settings-seg-btn');
            function current() {
                var v = '2';
            try { v = localStorage.getItem(KEY) === '1' ? '1' : '2'; } catch (e) {}
                return v;
            }
            function apply(v) {
                document.documentElement.classList.toggle('home-v2', v === '2');
                for (var i = 0; i < btns.length; i++) {
                    var on = btns[i].getAttribute('data-ver') === v;
                    btns[i].classList.toggle('is-on', on);
                    btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
                }
            }
            for (var i = 0; i < btns.length; i++) {
                btns[i].addEventListener('click', function () {
                    var v = this.getAttribute('data-ver');
                    try { localStorage.setItem(KEY, v); } catch (e) {}
                    apply(v);
                });
            }
            apply(current());
        })();

        /* 更新日志：设置面板里切到版本记录，内容取自 js/changelog.js 的 SITE_CHANGELOG */
        (function () {
            var entry = document.getElementById('changelogEntry');
            var panel = document.getElementById('settingsCl');
            var back = document.getElementById('clBack');
            var list = document.getElementById('clList');
            if (!entry || !panel) return;
            var bodyEl = settingsPanel.querySelector('.settings-body');

            function esc(v) {
                return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
                    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
                });
            }
            function render() {
                if (!list || list.getAttribute('data-ready') === '1') return;
                var data = window.SITE_CHANGELOG || [];
                var html = '';
                for (var i = 0; i < data.length; i++) {
                    var row = data[i] || {};
                    var items = row.items || [];
                    var lis = '';
                    for (var k = 0; k < items.length; k++) lis += '<li>' + esc(items[k]) + '</li>';
                    html += '<article class="cl-item">'
                        + '<div class="cl-head">'
                        + '<span class="cl-ver">' + esc(row.version) + '</span>'
                        + (row.latest ? '<span class="cl-tag">最新</span>' : '')
                        + '<span class="cl-date">' + esc(row.date) + '</span>'
                        + '</div>'
                        + (row.title ? '<p class="cl-title">' + esc(row.title) + '</p>' : '')
                        + '<ul class="cl-items">' + lis + '</ul>'
                        + '</article>';
                }
                list.innerHTML = html || '<p class="settings-note">还没有记录。</p>';
                list.setAttribute('data-ready', '1');
            }
            function clShow(on) {
                if (on) render();
                panel.hidden = !on;
                if (bodyEl) bodyEl.hidden = !!on;
                if (on && list) list.scrollTop = 0;
            }
            function clReset() {
                panel.hidden = true;
                if (bodyEl) bodyEl.hidden = false;
            }

            entry.addEventListener('click', function () { clShow(true); });
            if (back) back.addEventListener('click', function () { clShow(false); });
            if (settingsClose) settingsClose.addEventListener('click', clReset);
            if (settingsLink) settingsLink.addEventListener('click', clReset);
        })();

        /* 反馈：设置面板里切到反馈表单，提交写入本地服务的 feedback.json，后台管理页统一查看 */
        (function () {
            var entry = document.getElementById('feedbackEntry');
            var panel = document.getElementById('settingsFb');
            var back = document.getElementById('fbBack');
            var form = document.getElementById('fbForm');
            var typeEl = document.getElementById('fbType');
            var textEl = document.getElementById('fbText');
            var contactEl = document.getElementById('fbContact');
            var errEl = document.getElementById('fbError');
            var okEl = document.getElementById('fbOk');
            var submitBtn = document.getElementById('fbSubmit');
            if (!entry || !panel) return;
            if (!window.portfolioFeedback.local && submitBtn) submitBtn.textContent = '打开邮件草稿';
            var bodyEl = settingsPanel.querySelector('.settings-body');

            function fbShow(on) {
                panel.hidden = !on;
                if (bodyEl) bodyEl.hidden = !!on;
                if (on) {
                    if (errEl) errEl.hidden = true;
                    if (okEl) okEl.hidden = true;
                    if (textEl) textEl.focus();
                } else if (entry) {
                    entry.focus();
                }
            }
            function fbReset() {
                panel.hidden = true;
                if (bodyEl) bodyEl.hidden = false;
            }

            entry.addEventListener('click', function () { fbShow(true); });
            if (back) back.addEventListener('click', function () { fbShow(false); });
            if (settingsClose) settingsClose.addEventListener('click', fbReset);
            if (settingsLink) settingsLink.addEventListener('click', fbReset);

            if (!form) return;
            form.addEventListener('submit', function (e) {
                e.preventDefault();
                var text = textEl ? textEl.value.trim() : '';
                if (!text) {
                    if (okEl) okEl.hidden = true;
                    if (errEl) { errEl.textContent = '先写点内容再提交'; errEl.hidden = false; }
                    if (textEl) textEl.focus();
                    return;
                }
                if (errEl) errEl.hidden = true;
                if (okEl) okEl.hidden = true;
                if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = '提交中…'; }

                function restore() {
                    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = '提交反馈'; }
                }
                var payload = {
                    type: typeEl ? typeEl.value : 'other',
                    text: text,
                    contact: contactEl ? contactEl.value.trim() : '',
                    page: location.pathname,
                    ua: navigator.userAgent
                };
                if (!window.portfolioFeedback.local) {
                    var message = window.portfolioFeedback.draft(payload.type, text, payload.contact);
                    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = '打开邮件草稿'; }
                    if (okEl) { okEl.hidden = false; okEl.textContent = message; }
                    return;
                }
                fetch('/api/feedback', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                }).then(function (r) {
                    if (!r.ok) throw new Error('status ' + r.status);
                    return r.json();
                }).then(function (res) {
                    if (!res || !res.ok) throw new Error((res && res.error) || 'failed');
                    if (textEl) textEl.value = '';
                    if (contactEl) contactEl.value = '';
                    restore();
                    if (okEl) { okEl.textContent = '已收到，谢谢。后台管理页可以看到这条反馈。'; okEl.hidden = false; }
                }).catch(function () {
                    restore();
                    if (errEl) { errEl.textContent = '提交失败：需要本地预览服务在运行（localhost:8080）。'; errEl.hidden = false; }
                });
            });
        })();

        /* 开发工具轮盘：开发者模式里开关控制全局显隐，点圆钮工具沿弧线散出 */
        var glassDarkSwitch = document.getElementById('glassDarkSwitch');
    var GLASS_KEY = 'lpf.glass.dark';
    function applyGlassDark(on) {
        document.documentElement.classList.toggle('glass-dark', !!on);
        if (glassDarkSwitch) glassDarkSwitch.setAttribute('aria-checked', on ? 'true' : 'false');
    }
    try { applyGlassDark(document.documentElement.classList.contains('site-dark') || localStorage.getItem(GLASS_KEY) === '1'); } catch (e) { }
    if (glassDarkSwitch) {
        glassDarkSwitch.addEventListener('click', function () {
            var on = !document.documentElement.classList.contains('glass-dark');
            applyGlassDark(on);
            try { localStorage.setItem(GLASS_KEY, on ? '1' : '0'); } catch (e) { }
        });
    }
    var devWheelSwitch = document.getElementById('devWheelSwitch');
        var devWheel = document.getElementById('devWheel');
        var devWheelToggle = document.getElementById('devWheelToggle');
        var devWheelRing = document.getElementById('devWheelRing');
        var WHEEL_KEY = 'lpf.dev.wheel';
        var gridLayer = document.createElement('div');
        gridLayer.className = 'dev-grid-layer';
        document.body.appendChild(gridLayer);

        var tabletWheel = document.documentElement.hasAttribute('data-ipad');
        if (tabletWheel && devWheelToggle) {
            devWheelToggle.setAttribute('aria-controls', 'devWheelRing');
            devWheelToggle.querySelector('svg').innerHTML =
                '<path d="M5.5 4.5 1.5 9l4 4.5M12.5 4.5l4 4.5-4 4.5M10.5 2.5l-3 13"/>';
            devWheelRing.setAttribute('role', 'group');
            devWheelRing.setAttribute('aria-label', '开发工具');
            devWheelRing.querySelectorAll('button').forEach(function (item) { item.removeAttribute('role'); });
            document.addEventListener('pointerdown', function (e) {
                if (!devWheel.contains(e.target)) setWheelOpen(false);
            });
            document.addEventListener('keydown', function (e) {
                if (e.key === 'Escape' && devWheel.classList.contains('is-open')) {
                    setWheelOpen(false);
                    devWheelToggle.focus({preventScroll:true});
                }
            });
            if (settingsPanel) new MutationObserver(function () {
                if (settingsPanel.classList.contains('is-open')) setWheelOpen(false);
            }).observe(settingsPanel, {attributes:true, attributeFilter:['class']});
        }
        function placeWheelItems() {
            if (!devWheelRing) return;
            var items = devWheelRing.querySelectorAll('.dev-wheel-item');
            var n = items.length;
            var step = 44;
            var radius = 104;
            for (var i = 0; i < n; i++) {
                var deg = 180 + (i - (n - 1) / 2) * step;
                var rad = deg * Math.PI / 180;
                items[i].style.transform = 'translate(-50%, -50%) translate(' +
                    Math.round(Math.cos(rad) * radius) + 'px, ' + Math.round(Math.sin(rad) * radius) + 'px)';
                items[i].style.transitionDelay = (i * 24) + 'ms';
            }
            wheelItemState();
        }
        function wheelItemState() {
            if (!devWheelRing) return;
            var g = devWheelRing.querySelector('.dev-wheel-item[data-tool="guides"]');
            if (g) g.classList.toggle('is-on', window.__lpfGuides ? window.__lpfGuides.isOn() : true);
            var gr = devWheelRing.querySelector('.dev-wheel-item[data-tool="grid"]');
            if (gr) gr.classList.toggle('is-on', document.body.classList.contains('dev-grid-on'));
            var ou = devWheelRing.querySelector('.dev-wheel-item[data-tool="outline"]');
            if (ou) ou.classList.toggle('is-on', document.body.classList.contains('dev-outline-on'));
            if (tabletWheel) devWheelRing.querySelectorAll('button').forEach(function (item) {
                item.setAttribute('aria-pressed', String(item.classList.contains('is-on')));
            });
        }
        function setWheelOpen(open) {
            if (!devWheel) return;
            devWheel.classList.toggle('is-open', !!open);
            if (devWheelToggle) devWheelToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            if (open) placeWheelItems();
        }
        function setWheelVisible(on) {
            if (!devWheel) return;
            devWheel.hidden = !on;
            if (!on) setWheelOpen(false);
            if (devWheelSwitch) devWheelSwitch.setAttribute('aria-checked', on ? 'true' : 'false');
            try { localStorage.setItem(WHEEL_KEY, on ? '1' : '0'); } catch (e) {}
            wheelItemState();
        }
        if (devWheelToggle) placeWheelItems();
        if (devWheelToggle) {
            devWheelToggle.addEventListener('click', function (e) {
                if (dragMoved && e.detail) { dragMoved = false; return; }
                dragMoved = false;
                setWheelOpen(!devWheel.classList.contains('is-open'));
            });
        }
        if (devWheelRing) {
            devWheelRing.addEventListener('click', function (e) {
                var btn = e.target.closest('.dev-wheel-item');
                if (!btn) return;
                var tool = btn.getAttribute('data-tool');
                if (tool === 'guides') {
                    if (window.__lpfGuides) window.__lpfGuides.set(!window.__lpfGuides.isOn());
                } else if (tool === 'grid') {
                    document.body.classList.toggle('dev-grid-on');
                } else if (tool === 'outline') {
                    document.body.classList.toggle('dev-outline-on');
                }
                wheelItemState();
            });
        }
        if (devWheelSwitch) {
            devWheelSwitch.addEventListener('click', function () {
                var next = devWheelSwitch.getAttribute('aria-checked') !== 'true';
                setWheelVisible(next);
            });
            var wheelSaved = '0';
            try { wheelSaved = localStorage.getItem(WHEEL_KEY) || '0'; } catch (e) {}
            setWheelVisible(wheelSaved === '1');
        }

        var devBackendSwitch = document.getElementById('devBackendSwitch');
        var BACKEND_KEY = 'lpf.dev.backend';
        function applyBackend(on) {
            document.documentElement.classList.toggle('backend-hidden', !on);
            if (devBackendSwitch) devBackendSwitch.setAttribute('aria-checked', on ? 'true' : 'false');
        }
        if (devBackendSwitch) {
            var backendSaved = '0';
            try { backendSaved = localStorage.getItem(BACKEND_KEY) || '0'; } catch (e) {}
            applyBackend(backendSaved === '1');
            devBackendSwitch.addEventListener('click', function () {
                var next = devBackendSwitch.getAttribute('aria-checked') !== 'true';
                applyBackend(next);
                try { localStorage.setItem(BACKEND_KEY, next ? '1' : '0'); } catch (e) {}
            });
        }

        /* 轮盘可拖动：记住位置，窗口变化时收进可视区；轻点仍是展开/收起 */
        var WHEEL_POS_KEY = tabletWheel ? 'lpf.dev.wheel.ipad.pos' : 'lpf.dev.wheel.pos';
        var dragMoved = false;
        var dragFrom = null;
        if (tabletWheel && devWheel) {
            new MutationObserver(function () {
                if (devWheel.hidden) setWheelOpen(false);
                else restoreWheelPos();
            }).observe(devWheel, {attributes:true, attributeFilter:['hidden']});
        }
        function clampWheel(x, y) {
            if (tabletWheel) {
                var w = window.innerWidth, h = window.innerHeight;
                var bottomBar = document.documentElement.classList.contains('m-bottom-nav') ? 168 : 20;
                var left = w > 1000 ? 184 : 20;
                var right = w - 116;
                var top = Math.min(136, Math.max(12, (h - bottomBar - 96) / 2));
                var bottom = Math.max(top, h - bottomBar - 96);
                x = Math.max(left, Math.min(right, x));
                y = Math.max(top, Math.min(bottom, y));
                var side = x + 48 < w / 2 ? 1 : -1;
                var narrow = w < 552;
                var cx = Math.max(86, Math.min(w - 86, x + 48 + side * 186));
                var cy = Math.max(144, Math.min(h - bottomBar - 130, y + 48));
                if (narrow) {
                    x = side > 0 ? left : right;
                    cx = side > 0 ? w - 85 : 85;
                }
                devWheel.style.setProperty('--fan-x', (cx - x - 48) + 'px');
                devWheel.style.setProperty('--fan-y', (cy - y - 48) + 'px');
                devWheel.style.setProperty('--fan-curve', (narrow ? 0 : -side * 38) + 'px');
                return { x:x, y:y };
            }
            var maxX = window.innerWidth - 48 - 4;
            var maxY = window.innerHeight - 48 - 4;
            if (x < 4) x = 4;
            if (y < 4) y = 4;
            if (x > maxX) x = maxX;
            if (y > maxY) y = maxY;
            return { x: x, y: y };
        }
        function placeWheelAt(x, y, persist) {
            if (!devWheel) return;
            var p = clampWheel(x, y);
            devWheel.style.left = p.x + 'px';
            devWheel.style.top = p.y + 'px';
            if (persist) {
                try { localStorage.setItem(WHEEL_POS_KEY, p.x + ',' + p.y); } catch (e) {}
            }
        }
        function restoreWheelPos() {
            var saved = null;
            try { saved = localStorage.getItem(WHEEL_POS_KEY); } catch (e) {}
            if (saved) {
                var parts = saved.split(',');
                var sx = parseFloat(parts[0]);
                var sy = parseFloat(parts[1]);
                if (!isNaN(sx) && !isNaN(sy)) {
                    placeWheelAt(sx, sy, false);
                    return;
                }
            }
            placeWheelAt(window.innerWidth - 30 - 48, window.innerHeight / 2 - 24, false);
        }
        if (devWheel) {
            restoreWheelPos();
            window.addEventListener('resize', function () {
                if (!devWheel) return;
                placeWheelAt(parseFloat(devWheel.style.left) || 0, parseFloat(devWheel.style.top) || 0, false);
            });
        }
        if (devWheelToggle) {
            devWheelToggle.addEventListener('pointerdown', function (e) {
                if (e.button !== 0) return;
                var r = devWheel.getBoundingClientRect();
                dragMoved = false;
                dragFrom = { dx: e.clientX - r.left, dy: e.clientY - r.top };
                devWheel.classList.add('is-dragging');
                try { devWheelToggle.setPointerCapture(e.pointerId); } catch (err) {}
            });
            devWheelToggle.addEventListener('pointermove', function (e) {
                if (!dragFrom) return;
                var nx = e.clientX - dragFrom.dx;
                var ny = e.clientY - dragFrom.dy;
                var r = devWheel.getBoundingClientRect();
                if (!dragMoved && (Math.abs(nx - r.left) > 3 || Math.abs(ny - r.top) > 3)) dragMoved = true;
                if (dragMoved) {
                    if (tabletWheel && devWheel.classList.contains('is-open')) setWheelOpen(false);
                    placeWheelAt(nx, ny, false);
                }
            });
            function endDrag(e) {
                if (!dragFrom) return;
                dragFrom = null;
                devWheel.classList.remove('is-dragging');
                var left = parseFloat(devWheel.style.left) || 0;
                var top = parseFloat(devWheel.style.top) || 0;
                if (dragMoved) placeWheelAt(left, top, true);
                try { devWheelToggle.releasePointerCapture(e.pointerId); } catch (err) {}
            }
            devWheelToggle.addEventListener('pointerup', endDrag);
            devWheelToggle.addEventListener('pointercancel', endDrag);
        }
        if (devBack) devBack.addEventListener('click', function () {
            setDevMode(false);
            if (devModeEntry) devModeEntry.focus();
        });
        if (settingsLink) {
            settingsLink.setAttribute('aria-expanded', 'false');
            settingsLink.addEventListener('click', function (e) {
                e.preventDefault();
                setSettings(!settingsPanel.classList.contains('is-open'));
            });
        }
        if (settingsClose) {
            settingsClose.addEventListener('click', function () { setSettings(false); });
        }
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && settingsPanel.classList.contains('is-open')) setSettings(false);
        });
        document.addEventListener('mousedown', function (e) {
            if (!settingsPanel.classList.contains('is-open')) return;
            if (settingsPanel.contains(e.target) || e.target.closest('#glassLab, #devWheel.sampling')) return;
            if (settingsLink && settingsLink.contains(e.target)) return;
            setSettings(false);
        });
    }

    var yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    /* 侧栏品牌区分隔线对齐页头横线：先收上内距再补下内距，任何宽度都落在同一高度 */
    (function alignBrandRule() {
        var brand = document.querySelector('.sb-brand');
        var head = document.querySelector('.screen-head');
        var inner = document.querySelector('.sb-inner');
        if (!brand) return;
        /* 分隔线固定落在 129px：此前首页跟着页头横线走，而页头高度随视口变化
           （如 1280×700 只有 94px），换页时整个导航会上下跳；现在所有页面同一常数，
           1440×900 下与页头横线正好重合，小视口也保持导航位置不变 */
        var FALLBACK_BOTTOM = 129;
        function align() {
            brand.style.paddingBottom = '';
            brand.style.minHeight = '';
            if (inner) inner.style.paddingTop = '';
            var target = FALLBACK_BOTTOM;
            var bottom = brand.getBoundingClientRect().bottom;
            if (bottom > target && inner) {
                var baseTop = parseFloat(getComputedStyle(inner).paddingTop) || 26;
                var shrink = Math.min(baseTop, bottom - target);
                inner.style.paddingTop = (baseTop - shrink) + 'px';
                bottom = brand.getBoundingClientRect().bottom;
            }
            var base = parseFloat(getComputedStyle(brand).paddingBottom) || 22;
            if (bottom < target) {
                /* 只补实际差值，且最多补 24px：防字体未就绪时测得偏短、内距被越加越大 */
                var add = Math.min(24, Math.max(0, Math.round(target - bottom)));
                brand.style.paddingBottom = Math.round(base + add) + 'px';
            }
            /* 收尾微调：把亚像素差补掉，保证分隔线与页头横线严格重合 */
            var rest = target - brand.getBoundingClientRect().bottom;
            if (Math.abs(rest) > 0.4) {
                var now = parseFloat(getComputedStyle(brand).paddingBottom) || base;
                brand.style.paddingBottom = Math.max(0, now + rest) + 'px';
            }
        }
        align();
        var t = null;
        window.addEventListener('resize', function () {
            clearTimeout(t);
            t = setTimeout(align, 120);
        });
        window.addEventListener('load', align);
    })();

    /* ---------- 设置面板：背景预设（选中的先高亮，点应用才生效） ---------- */
    (function () {
        var track = document.getElementById('bgTrack');
        if (!track) return;
        var KEY = 'lpf.bg.preset';
        var PRESETS = [
            { id: 'crease', label: '皱纸' },
            { id: 'ascii', label: '云雾' },
            { id: 'paper', label: '纯白' },
            { id: 'warm', label: '米白' },
            { id: 'grid', label: '细网格' },
            { id: 'glow', label: '柔光' },
            { id: 'papergrain', label: '纸纹' },
            { id: 'linen', label: '亚麻' },
            { id: 'bloom', label: '光晕' },
            { id: 'mist', label: '冷雾' },
            { id: 'hills', label: '山雾' },
            { id: 'cloud', label: '字符云' }
        ];
        var current = 'crease';
        try { current = localStorage.getItem(KEY) || 'crease'; } catch (e) { }
        if (!PRESETS.some(function (p) { return p.id === current; })) current = 'crease';
        var pending = current;
        var currentLb = document.getElementById('bgCurrent');
        var applyBtn = document.getElementById('bgApply');
        var prev = document.getElementById('bgPrev');
        var next = document.getElementById('bgNext');

        track.innerHTML = PRESETS.map(function (p) {
            return '<button type="button" class="bg-thumb" data-bg="' + p.id + '" role="option" aria-selected="false">' +
                '<span class="bg-thumb-face"></span><span class="bg-thumb-lb">' + p.label + '</span></button>';
        }).join('');

        function labelOf(id) {
            var hit = PRESETS.filter(function (p) { return p.id === id; })[0];
            return hit ? hit.label : id;
        }
        function sync() {
            Array.prototype.forEach.call(track.querySelectorAll('.bg-thumb'), function (b) {
                var on = b.getAttribute('data-bg') === pending;
                b.classList.toggle('is-selected', on);
                b.setAttribute('aria-selected', on ? 'true' : 'false');
            });
            if (currentLb) {
                currentLb.textContent = '当前：' + labelOf(current) + (pending !== current ? '　· 选中：' + labelOf(pending) : '');
            }
        }
        track.addEventListener('click', function (e) {
            var b = e.target.closest ? e.target.closest('.bg-thumb') : null;
            if (!b) return;
            pending = b.getAttribute('data-bg');
            sync();
            if (b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
        });
        function step(dir) {
            var item = track.querySelector('.bg-thumb');
            var w = item ? item.getBoundingClientRect().width + 10 : 110;
            track.scrollBy({ left: dir * w * 2, behavior: 'smooth' });
        }
        /* 鼠标停在「背景」区块任意位置时，滚轮改为横向浏览：
           每滚动一格只前进/后退一张（按缩略图实际步距对齐，不会一下跳过好几张），
           滚到两端自动绕回另一端；切换仍然只认点击。 */
        var picker = document.querySelector('.bg-picker');
        var wheelZone = (picker && picker.closest) ? (picker.closest('.settings-section') || picker) : picker;
        var wheelAcc = 0, wheelLast = 0;
        if (wheelZone) wheelZone.addEventListener('wheel', function (e) {
            var raw = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
            if (!raw) return;
            e.preventDefault();
            var now = Date.now();
            if (now - wheelLast < 140) { wheelAcc = 0; return; }
            var unit = e.deltaMode === 1 ? 16 : (e.deltaMode === 2 ? track.clientWidth : 1);
            wheelAcc += Math.abs(raw) * unit;
            if (wheelAcc < 12) return;
            wheelAcc = 0;
            wheelLast = now;
            var thumbs = track.querySelectorAll('.bg-thumb');
            if (thumbs.length < 2) return;
            var r0 = thumbs[0].getBoundingClientRect();
            var r1 = thumbs[1].getBoundingClientRect();
            var stride = r1.left - r0.left;
            if (!stride || stride < 8) stride = r0.width + 10;
            var maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
            var maxIdx = Math.max(0, Math.round(maxScroll / stride));
            var idx = Math.round(track.scrollLeft / stride);
            var target = idx + (raw > 0 ? 1 : -1);
            if (target < 0) target = maxIdx;
            else if (target > maxIdx) target = 0;
            track.scrollTo({ left: Math.min(maxScroll, Math.max(0, target * stride)), behavior: 'smooth' });
        }, { passive: false });
        if (prev) prev.addEventListener('click', function () { step(-1); });
        if (next) next.addEventListener('click', function () { step(1); });
        /* 字符云是独立的动效页，用全屏 iframe 承载；首次选中才加载，避免平时白跑动画 */
        var inSub = /\/(category|project)\//.test(location.pathname);
        var prefix = inSub ? '../' : '';
        function ensureCloudFrame() {
            if (document.querySelector('.bg-cloud-frame')) return;
            var fr = document.createElement('iframe');
            fr.className = 'bg-cloud-frame';
            fr.setAttribute('aria-hidden', 'true');
            fr.setAttribute('tabindex', '-1');
            fr.setAttribute('title', '字符云背景');
            fr.src = prefix + 'styles/ascii-cloud.html';
            document.body.appendChild(fr);
        }
        if (current === 'cloud') ensureCloudFrame();
        if (applyBtn) applyBtn.addEventListener('click', function () {
            current = pending;
            try { localStorage.setItem(KEY, current); } catch (e) { }
            document.documentElement.setAttribute('data-bg', current);
            if (current === 'cloud') ensureCloudFrame();
            sync();
        });
        document.documentElement.setAttribute('data-bg', current);
        sync();
        var sel = track.querySelector('.bg-thumb.is-selected');
        if (sel && sel.scrollIntoView) sel.scrollIntoView({ block: 'nearest', inline: 'center' });
    })();
})();

