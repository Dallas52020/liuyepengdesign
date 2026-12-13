/* 新版本提示：每个版本只提醒一次。
   版本号取 window.SITE_VERSION（js/changelog.js 里维护），
   访客点「知道了」后写入 localStorage，同一版本不再出现。 */
(function () {
    var VERSION = window.SITE_VERSION || '';
    if (!VERSION) return;

    var KEY = 'lpf.seen.version';
    var seen = '';
    try { seen = localStorage.getItem(KEY) || ''; } catch (e) { seen = ''; }
    if (seen === VERSION) return;

    var TITLE = window.SITE_UPDATE_TITLE || '导航与设置换成液态玻璃';

    function mount() {
        if (document.querySelector('.update-note')) return;
        var box = document.createElement('div');
        box.className = 'update-note';
        box.setAttribute('role', 'status');
        box.innerHTML =
            '<div class="update-note__top">' +
            '<span class="update-note__ver">新版本 ' + VERSION + '</span>' +
            '<button type="button" class="update-note__close" aria-label="关闭提示">' +
            '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
            '</button></div>' +
            '<p class="update-note__title">' + TITLE + '</p>' +
            '<div class="update-note__actions">' +
            '<button type="button" class="update-note__more">看看更新了什么</button>' +
            '<button type="button" class="update-note__ok">知道了</button>' +
            '</div>';
        document.body.appendChild(box);
        requestAnimationFrame(function () { box.classList.add('is-on'); });

        box.querySelector('.update-note__close').addEventListener('click', function () { dismiss(); });
        box.querySelector('.update-note__ok').addEventListener('click', function () { dismiss(); });
        box.querySelector('.update-note__more').addEventListener('click', function () { openChangelog(); });
    }

    function dismiss() {
        var box = document.querySelector('.update-note');
        try { localStorage.setItem(KEY, VERSION); } catch (e) {}
        if (!box) return;
        box.classList.remove('is-on');
        setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 260);
    }

    function openChangelog() {
        window.__lpfWantChangelog = true;
        var link = document.querySelector('.sb-item[data-nav="settings"] .sb-link');
        var panel = document.getElementById('settingsPanel');
        if (link) { link.click(); }
        else if (panel) { panel.classList.add('is-open'); }
        window.dispatchEvent(new CustomEvent('lpf:open-changelog'));
        dismiss();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mount);
    } else {
        setTimeout(mount, 900);
    }
})();
