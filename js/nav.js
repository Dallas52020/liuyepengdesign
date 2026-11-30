/* ============================================================
   全站导航：左侧边栏（原顶栏 + 页脚整合）
   ------------------------------------------------------------
   · 桌面：悬停 / 聚焦分类 → 右侧飞出面板列出该分类项目
   · 窄屏：侧边栏收为抽屉，分类用 ＋ 就地展开
   · BASE 由 <body data-base="../"> 决定，首页为空
   ============================================================ */
(function () {
    var BASE = document.body.getAttribute('data-base') || '';
    var works = window.SITE_WORKS || [];
    var catMeta = window.SITE_CAT || {};

    var sidebar = document.getElementById('sidebar');
    var fly = document.getElementById('sbFlyout');
    var flyInner = document.getElementById('flyInner');
    var menuBtn = document.getElementById('sbMenuBtn');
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
        var guidePool = [];
        var guideSig = '';
        function paintCardGuides() {
            var on = !document.body.classList.contains('guides-hidden') &&
                     document.body.classList.contains('homepage');
            guideLayer.style.display = on ? 'block' : 'none';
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
        if (open && settingsClose) settingsClose.focus();
    }
    if (settingsPanel) {
        // 卡片透明度：只调首页卡片的玻璃白底浓度（--card-alpha），图片与文字不受影响
        var CARD_ALPHA_KEY = 'lpf.card.alpha';
        var cardAlphaEl = document.getElementById('cardAlpha');
        var cardAlphaValEl = document.getElementById('cardAlphaVal');
        function applyCardAlpha(v) {
            var n = Math.max(0, Math.min(100, Number(v)));
            if (isNaN(n)) n = 55;
            document.documentElement.style.setProperty('--card-alpha', (n / 100).toFixed(2));
            // 往透明端拖时同步收模糊与饱和：55% 及以上保持原来的 22px / 150%，
            // 低于 55% 按比例退到 0，卡片才会真的透出来。
            var k = Math.min(1, n / 55);
            document.documentElement.style.setProperty('--card-blur', (22 * k).toFixed(1) + 'px');
            document.documentElement.style.setProperty('--card-sat', (100 + 50 * k).toFixed(0) + '%');
            if (cardAlphaValEl) cardAlphaValEl.textContent = Math.round(n) + '%';
            if (cardAlphaEl) cardAlphaEl.value = String(Math.round(n));
        }
        if (cardAlphaEl) {
            var savedAlpha = localStorage.getItem(CARD_ALPHA_KEY);
            applyCardAlpha(savedAlpha === null ? 55 : savedAlpha);
            cardAlphaEl.addEventListener('input', function () {
                applyCardAlpha(cardAlphaEl.value);
                try { localStorage.setItem(CARD_ALPHA_KEY, String(cardAlphaEl.value)); } catch (e) {}
            });
        }

        // 导航栏透明度：只调左侧侧栏的磨砂白底浓度（--nav-alpha），与卡片滑块同一套映射
        var NAV_ALPHA_KEY = 'lpf.nav.alpha';
        var navAlphaEl = document.getElementById('navAlpha');
        var navAlphaValEl = document.getElementById('navAlphaVal');
        function applyNavAlpha(v) {
            var n = Math.max(0, Math.min(100, Number(v)));
            if (isNaN(n)) n = 55;
            var r = document.documentElement.style;
            r.setProperty('--nav-alpha', (n / 100).toFixed(2));
            var k = Math.min(1, n / 55);
            r.setProperty('--nav-blur', (22 * k).toFixed(1) + 'px');
            r.setProperty('--nav-sat', (100 + 50 * k).toFixed(0) + '%');
            if (navAlphaValEl) navAlphaValEl.textContent = Math.round(n) + '%';
            if (navAlphaEl) navAlphaEl.value = String(Math.round(n));
        }
        if (navAlphaEl) {
            var savedNavAlpha = localStorage.getItem(NAV_ALPHA_KEY);
            applyNavAlpha(savedNavAlpha === null ? 55 : savedNavAlpha);
            navAlphaEl.addEventListener('input', function () {
                applyNavAlpha(navAlphaEl.value);
                try { localStorage.setItem(NAV_ALPHA_KEY, String(navAlphaEl.value)); } catch (e) {}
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

        /* 开发工具轮盘：开发者模式里开关控制全局显隐，点圆钮工具沿弧线散出 */
        var devWheelSwitch = document.getElementById('devWheelSwitch');
        var devWheel = document.getElementById('devWheel');
        var devWheelToggle = document.getElementById('devWheelToggle');
        var devWheelRing = document.getElementById('devWheelRing');
        var WHEEL_KEY = 'lpf.dev.wheel';
        var gridLayer = document.createElement('div');
        gridLayer.className = 'dev-grid-layer';
        document.body.appendChild(gridLayer);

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
            devWheelToggle.addEventListener('click', function () {
                if (dragMoved) { dragMoved = false; return; }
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

        /* 后台入口开关：控制在左侧导航栏里是否出现「后台管理」入口。
           后台页面还没加，这里先把状态落在 html.backend-hidden 上，
           入口一旦挂上 data-nav="admin" 就自动受它控制。 */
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
        var WHEEL_POS_KEY = 'lpf.dev.wheel.pos';
        var dragMoved = false;
        var dragFrom = null;
        function clampWheel(x, y) {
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
                if (dragMoved) placeWheelAt(nx, ny, false);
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
            if (settingsPanel.contains(e.target)) return;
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
        if (!brand || !head) return;
        function align() {
            brand.style.paddingBottom = '';
            brand.style.minHeight = '';
            if (inner) inner.style.paddingTop = '';
            var target = head.getBoundingClientRect().bottom;
            var bottom = brand.getBoundingClientRect().bottom;
            if (bottom > target && inner) {
                var baseTop = parseFloat(getComputedStyle(inner).paddingTop) || 26;
                var shrink = Math.min(baseTop, bottom - target);
                inner.style.paddingTop = (baseTop - shrink) + 'px';
                bottom = brand.getBoundingClientRect().bottom;
            }
            var base = parseFloat(getComputedStyle(brand).paddingBottom) || 22;
            if (bottom < target) {
                brand.style.paddingBottom = Math.round(base + (target - bottom)) + 'px';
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
            { id: 'ascii', label: '云雾' },
            { id: 'paper', label: '纯白' },
            { id: 'warm', label: '米白' },
            { id: 'grid', label: '细网格' },
            { id: 'glow', label: '柔光' },
            { id: 'cloud', label: '字符云' }
        ];
        var current = 'ascii';
        try { current = localStorage.getItem(KEY) || 'ascii'; } catch (e) { }
        if (!PRESETS.some(function (p) { return p.id === current; })) current = 'ascii';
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
