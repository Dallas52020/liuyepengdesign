/* iPad 从历史记录恢复时也检查设置样式。新样式加载成功后再替换旧表。 */
(function () {
    var root = document.documentElement;
    if (!root.hasAttribute('data-ipad') && navigator.maxTouchPoints > 1 &&
        /Macintosh|iPad/.test(navigator.userAgent)) {
        root.setAttribute('data-ipad', '');
    }
    if (!root.hasAttribute('data-ipad')) return;
    var revision = 334;
    var pending = false;
    function checkStyles() {
        if (pending || Number(getComputedStyle(root).getPropertyValue('--ipad-settings-revision')) >= revision) return;
        var current = document.querySelector('link[rel="stylesheet"][href*="css/style.css"]');
        if (!current) return;
        var url = new URL(current.href);
        if (Number(url.searchParams.get('v')) >= revision) return;
        url.searchParams.set('v', revision);
        var fresh = current.cloneNode(false);
        fresh.href = url.href;
        pending = true;
        fresh.onload = function () { current.remove(); pending = false; };
        fresh.onerror = function () { fresh.remove(); pending = false; };
        current.after(fresh);
    }
    checkStyles();
    window.addEventListener('pageshow', function (event) {
        if (event.persisted) checkStyles();
    });
})();

/* ============================================================
   悬浮导航栏 · 交互（只服务 data-nav="float"）
   ------------------------------------------------------------
   这个文件只在选中「悬浮」时做三件事，其余三套样式不加载、不执行：

   1. 悬停高光块：指针进入某一项时，一块圆角玻璃跟过去（.sb-hoverglass）；
   2. 受光高光：指针在面板上移动时，把鼠标位置写成 --mx/--my，
      由 css/nav-float.css 的 ::before 画成跟随的柔光；
   3. 探出：收起状态下指针停在胶囊上，面板向外展开成全宽（.is-peek），
      离开后收回；正文宽度不动，所以不会推挤内容。

   移动端（<=1000px）不启用以上交互，悬浮版式在那里退回抽屉。
   ============================================================ */
(function () {
    var html = document.documentElement;
    var MQ = window.matchMedia('(max-width: 1000px)');
    var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)');

    var sb = null;
    var hover = null;
    var peekTimer = null;
    var raf = 0;
    var lastItem = null;

    function isFloat() { return html.getAttribute('data-nav') === 'float'; }
    function enabled() { return isFloat() && !MQ.matches && !document.documentElement.hasAttribute('data-glass-nav'); }

    function ensureHover() {
        if (!sb) sb = document.querySelector('.sidebar');
        if (!sb) return null;
        if (!hover || !hover.isConnected) {
            hover = document.createElement('div');
            hover.className = 'sb-hoverglass';
            hover.setAttribute('aria-hidden', 'true');
            sb.appendChild(hover);
        }
        return hover;
    }

    /* 高光块跟到某一项下面：位置相对面板顶边计算，宽度跟着面板当前宽度走
       （收起态 72 → 48 宽的圆角块，探出/展开态 260 → 236 宽的圆角块） */
    function moveHover(item) {
        var h = ensureHover();
        if (!h || !item) return;
        lastItem = item;
        var sr = sb.getBoundingClientRect();
        var ir = item.getBoundingClientRect();
        var top = ir.top - sr.top;
        var w = Math.max(40, Math.round(sr.width) - 24);
        h.style.width = w + 'px';
        h.style.left = '12px';
        h.style.height = Math.round(ir.height - 6) + 'px';
        h.style.transform = 'translate3d(0,' + Math.round(top + 3) + 'px,0)';
        h.classList.add('is-on');
    }
    /* 面板宽度在动画（展开↔收起、收起↔探出）时，高光块按新宽度重算一次 */
    function reflowHover() {
        if (lastItem && lastItem.isConnected && hover && hover.classList.contains('is-on')) moveHover(lastItem);
    }
    function hideHover() {
        if (hover) hover.classList.remove('is-on');
    }

    function clearPeek() {
        clearTimeout(peekTimer);
        if (sb) sb.classList.remove('is-peek');
    }
    function schedulePeekOff() {
        clearTimeout(peekTimer);
        peekTimer = setTimeout(clearPeek, 240);
    }

    /* 指针位置 → 受光高光的圆心 */
    function trackLight(e) {
        if (!sb) return;
        if (raf) return;
        raf = requestAnimationFrame(function () {
            raf = 0;
            var r = sb.getBoundingClientRect();
            var x = ((e.clientX - r.left) / r.width) * 100;
            var y = ((e.clientY - r.top) / r.height) * 100;
            sb.style.setProperty('--mx', x.toFixed(1) + '%');
            sb.style.setProperty('--my', y.toFixed(1) + '%');
        });
    }

    function onOver(e) {
        if (!enabled()) return;
        var item = e.target.closest && e.target.closest('.sb-item');
        if (item) moveHover(item);
    }
    function onMove(e) {
        if (!enabled()) return;
        trackLight(e);
    }
    function onEnter() {
        if (!enabled()) return;
        if (!sb) sb = document.querySelector('.sidebar');
        if (sb) sb.classList.add('is-pointing');
        if (html.classList.contains('sb-collapsed') && sb) {
            clearTimeout(peekTimer);
            sb.classList.add('is-peek');
            /* 宽度补间结束后高光块按新宽度重算（否则会停在 72 宽的 48px 尺寸） */
            setTimeout(reflowHover, 360);
        }
    }
    function onLeave() {
        if (sb) sb.classList.remove('is-pointing');
        hideHover();
        if (sb && sb.classList.contains('is-peek')) schedulePeekOff();
    }

    var bound = false;
    function bind() {
        if (bound) return;
        sb = document.querySelector('.sidebar');
        if (!sb) return;
        bound = true;
        sb.addEventListener('pointerenter', onEnter);
        sb.addEventListener('pointerleave', onLeave);
        sb.addEventListener('pointerover', onOver);
        sb.addEventListener('pointermove', onMove);
    }
    function unbind() {
        if (!bound || !sb) { bound = false; return; }
        sb.removeEventListener('pointerenter', onEnter);
        sb.removeEventListener('pointerleave', onLeave);
        sb.removeEventListener('pointerover', onOver);
        sb.removeEventListener('pointermove', onMove);
        clearPeek();
        clearTimeout(peekTimer);
        if (hover) { hover.remove(); hover = null; }
        sb.classList.remove('is-pointing', 'is-peek');
        bound = false;
    }

    function sync() {
        if (enabled()) bind();
        else unbind();
    }

    /* 切换导航栏样式、换挡、改窗口尺寸都要重新绑定 */
    if (window.MutationObserver) {
        new MutationObserver(sync).observe(html, {
            attributes: true,
            attributeFilter: ['data-nav', 'class']
        });
    }
    if (MQ.addEventListener) MQ.addEventListener('change', sync);
    else if (MQ.addListener) MQ.addListener(sync);

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', sync);
    } else {
        sync();
    }

    /* ---------- 红色游标：一块跟着当前页走的红玻璃 ---------- */
    (function redCursor() {
        var MQ = window.matchMedia('(max-width: 1000px)');
        var sb = null;
        var blob = null;
        var timer = 0;

        function enabled() {
            return document.documentElement.getAttribute('data-nav') === 'float' && !MQ.matches && !document.documentElement.hasAttribute('data-glass-nav');
        }
        function ensure() {
            if (!sb) sb = document.querySelector('.sidebar');
            if (!sb) return null;
            if (!blob) {
                blob = document.createElement('i');
                blob.className = 'sb-redblob';
                blob.setAttribute('aria-hidden', 'true');
                sb.appendChild(blob);
            }
            return blob;
        }
        function place(animate) {
            if (!enabled()) { if (blob) blob.classList.remove('is-on'); return; }
            var b = ensure();
            if (!b) return;
            var item = sb.querySelector('.sb-item.is-active');
            if (!item) { b.classList.remove('is-on'); return; }
            var sr = sb.getBoundingClientRect();
            var ir = item.getBoundingClientRect();
            var pill = document.documentElement.classList.contains('sb-collapsed') && !sb.classList.contains('is-peek');
            var width = pill ? 40 : Math.round(sr.width - 48);
            var left = pill ? Math.round((sr.width - 40) / 2) : 24;
            if (animate === false) b.style.transition = 'none';
            b.style.left = left + 'px';
            b.style.top = Math.round(ir.top - sr.top + 3) + 'px';
            b.style.width = width + 'px';
            b.style.height = Math.round(ir.height - 6) + 'px';
            if (animate === false) { void b.offsetWidth; b.style.transition = ''; }
            b.classList.add('is-on');
        }
        function soon(animate) {
            clearTimeout(timer);
            timer = setTimeout(function () { place(animate); }, 30);
        }

        window.addEventListener('load', function () { place(false); });
        window.addEventListener('resize', function () { soon(false); });
        MQ.addEventListener('change', function () { soon(false); });
        document.addEventListener('click', function (e) {
            var link = e.target.closest && e.target.closest('.sidebar .sb-item');
            if (!link) return;
            setTimeout(function () { place(); }, 10);
            setTimeout(function () { place(); }, 420);
        });
        if (window.MutationObserver) {
            var mo = new MutationObserver(function () { soon(); });
            mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-nav'] });
            var attach = setInterval(function () {
                var s = document.querySelector('.sidebar');
                if (!s) return;
                clearInterval(attach);
                sb = s;
                mo.observe(s, { attributes: true, attributeFilter: ['class'] });
                place(false);
            }, 200);
        }
        /* 侧栏里出现新内容（比如分类展开）时也重新对位 */
        document.addEventListener('transitionend', function (e) {
            if (e.target && e.target.classList && e.target.classList.contains('sidebar')) soon(false);
        }, true);
        setTimeout(function () { place(false); }, 500);
        setTimeout(function () { place(false); }, 1200);
    })();
})();
