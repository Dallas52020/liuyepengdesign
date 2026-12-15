/* 本地版本 0.12.1 · 线上版本 0.12.1 · 大版本更新才同步上线 */
/* ============================================================
   静态作品集站点生成器（三级树形）
   ------------------------------------------------------------
   输入：js/data.js（UMD: module.exports = { works, catMeta }）
   输出：category/<slug>.html  +  project/<slug>.html
   运行：node build-pages.js
   ⚠ 子页的左侧边栏（.sidebar / .sb-flyout / .sb-menu-btn / .sb-backdrop）
     必须与 index.html 保持字节级一致，唯一允许的差异是链接前缀 ../。
   ============================================================ */
const fs = require('fs');
const path = require('path');
const { works, catMeta } = require('./js/data.js');
const ICO = require('./js/sb-icons.cjs');

const ROOT = __dirname;
const BRAND = '刘业鹏';
const BRAND_EN = 'Portfolio';
const CSS_V = 330, DATA_V = 11, NAV_V = 180, SITE_V = 2, BG_V = 8, SHOW_V = 21, ASCII_V = 11, ALBUM_V = 2, CHANGELOG_V = 3;   // 改动对应文件时各自 +1
const UPDATE_V = 2;

/* ---------- 相册清单（自动生成 js/albums.js） ----------
   规则：优先读 images/album/<slug>/ 下的图片（按文件名排序）；
        没有专属图时回退到 images/projects/<slug>.jpg 与 <slug>-1..4.jpg。
   往后只要把照片丢进 images/album/<slug>/，重建即可出现在相册里。 */
const studio = require('./studio-projects.json');
function buildAlbums() {
    const out = {};
    const albumWorks = works.concat(studio.filter(item=>!works.some(w=>w.slug===item.slug)));
    albumWorks.forEach((w) => {
        const list = [];
        const dir = path.join(ROOT, 'images', 'album', w.slug);
        if (fs.existsSync(dir)) {
            fs.readdirSync(dir)
                .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
                .sort()
                .forEach((f) => {
                    list.push({ src: 'images/album/' + w.slug + '/' + encodeURIComponent(f), caption: w.title, credit: studio.some(item=>item.slug===w.slug) ? 'PARALAB Studio' : '刘业鹏' });
                });
        }
        if (!list.length) {
            const cover = 'images/projects/' + w.slug + '.jpg';
            if (fs.existsSync(path.join(ROOT, cover))) {
                list.push({ src: cover, caption: w.title, credit: '刘业鹏' });
            }
            [1, 2, 3, 4].forEach((k) => {
                const rel = 'images/projects/' + w.slug + '-' + k + '.jpg';
                if (fs.existsSync(path.join(ROOT, rel))) {
                    list.push({ src: rel, caption: w.title + ' · ' + k, credit: '刘业鹏' });
                }
            });
        }
        if (list.length) {
            const card = 'images/projects/card/' + w.slug + '.jpg';
            list[0].thumb = fs.existsSync(path.join(ROOT, card)) ? card : list[0].src;
            out[w.slug] = list;
        }
    });
    for (const item of studio) {
        if (!out[item.slug]?.length) throw Error('Studio 图集缺失 '+item.slug);
    }
    const js = '/* 自动生成：build-pages.js 扫描 images/album/<slug>/ 与 images/projects/<slug>*.jpg 生成，勿手改 */\n' +
        'const ALBUMS = ' + JSON.stringify(out, null, 2) + ';\n' +
        "if (typeof module !== 'undefined' && module.exports) module.exports = { albums: ALBUMS };\n" +
        "if (typeof window !== 'undefined') { window.ALBUMS = ALBUMS; window.STUDIO_WORKS = " + JSON.stringify(studio) + "; }\n";
    fs.writeFileSync(path.join(ROOT, 'js', 'albums.js'), js, 'utf8');
    return out;
}

/* ---------- 转义 ---------- */
function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function attr(s) { return esc(s).replace(/"/g, '&quot;'); }

/* 状态 pill 徽章（与 nav.js / showcase.js 保持同一映射） */
function statusBadge(status) {
    if (!status) return '';
    const label = status;
    const map = { '已建成': 'built', '建设中': 'building', '已暂停': 'paused' };
    const cls = map[label] || 'unknown';
    return `<span class="status-badge status-${cls}">${esc(label)}</span>`;
}

/* ============================================================
   时间：统一解析 / 排序 / 分组
   ------------------------------------------------------------
   数据字段（见 js/data.js）：
     start / end : YYYYMM（数字或字符串，如 202603），缺省为 null
     period      : YYYYMMDD，旧的内部排序键，start 缺失时作为兜底
   只有一处解析、一处排序、一处分组 —— 新增项目只要填了 start，
   重新执行 node build-pages.js 就会自动落到正确的年份分段与位置。
   ============================================================ */
const ONGOING_STATUS = ['建设中', '进行中'];

/** 归一为 YYYYMM；无值 / 非法值返回 0 */
function ym(v) {
    if (v == null || v === '') return 0;
    const n = parseInt(String(v).replace(/[^\d]/g, ''), 10);
    if (!n) return 0;
    return n > 999999 ? Math.floor(n / 100) : n;     // 兼容 YYYYMMDD
}
function startYM(w) { return ym(w.start) || ym(w.period); }
function endYM(w) { return ym(w.end); }
function fmtYM(n) { return n ? Math.floor(n / 100) + '.' + String(n % 100).padStart(2, '0') : ''; }
function isOngoing(w) { return ONGOING_STATUS.indexOf(w.status) >= 0; }

/** 起止时间文案：只有起点时按状态补「至今」或只显示节点 */
function timeText(w) {
    const s = startYM(w), e = endYM(w);
    if (!s && !e) return '时间待补';
    if (s && e) return fmtYM(s) + ' – ' + fmtYM(e);
    if (s && isOngoing(w)) return fmtYM(s) + ' – 至今';
    return fmtYM(s);
}

function catLabel(k) { return (catMeta[k] && catMeta[k].label) || k; }
function uniq(arr) { return arr.filter((v, i, a) => a.indexOf(v) === i); }

/** 统一排序：进行中置顶 → 时间由新到旧 → 无时间的排最后 → 同时间按名称 */
function sortWorks(list) {
    return list.slice().sort(function (a, b) {
        const ao = isOngoing(a) ? 0 : 1, bo = isOngoing(b) ? 0 : 1;
        if (ao !== bo) return ao - bo;
        const av = startYM(a), bv = startYM(b);
        if (av !== bv) {
            if (!av) return 1;
            if (!bv) return -1;
            return bv - av;
        }
        return String(a.title).localeCompare(String(b.title), 'zh-Hans-CN');
    });
}

/** 某一年份分段的概述（由数据推导，不写死） */
function yearSummary(y, items, years) {
    const cats = uniq(items.map((w) => w.cat)).map(catLabel);
    const ms = items.map((w) => startYM(w) % 100).sort((a, b) => a - b);
    const monthText = ms.length > 1 ? ms[0] + ' – ' + ms[ms.length - 1] + ' 月' : ms[0] + ' 月';
    const done = items.filter((w) => w.status === '已建成').length;
    let s = y + ' 年共 ' + items.length + ' 个项目，集中在 ' + monthText + '，覆盖 ' + cats.join('、') + '。';
    if (done) s += '其中 ' + done + ' 项已建成落地。';
    if (years.length > 1) {
        if (y === years[0]) s += '这是目前记录中最新的实践阶段。';
        else if (y === years[years.length - 1]) s += '这是目前记录中最早的阶段。';
    }
    return s;
}

/** 统一分组：进行中 → 各年份（由新到旧）→ 时间待补 */
function groupStages(list) {
    const sorted = sortWorks(list);
    const ongoing = sorted.filter(isOngoing);
    const rest = sorted.filter((w) => !isOngoing(w));
    const stages = [];

    if (ongoing.length) {
        const cats = uniq(ongoing.map((w) => w.cat)).map(catLabel);
        stages.push({
            id: 'stage-ongoing', no: '进行中', en: 'In Progress', items: ongoing,
            sum: '正在推进的 ' + ongoing.length + ' 个项目，覆盖 ' + cats.join('、') +
                '，处于现场实施或持续迭代阶段，尚未形成最终结果，因此排在时间线最前。'
        });
    }

    const dated = rest.filter((w) => startYM(w));
    const undated = rest.filter((w) => !startYM(w));
    const years = uniq(dated.map((w) => Math.floor(startYM(w) / 100))).sort((a, b) => b - a);
    years.forEach((y) => {
        const items = dated.filter((w) => Math.floor(startYM(w) / 100) === y);
        stages.push({ id: 'stage-' + y, no: String(y), en: String(y), items: items, sum: yearSummary(y, items, years) });
    });

    if (undated.length) {
        stages.push({
            id: 'stage-tbd', no: '时间待补', en: 'To be dated', items: undated,
            sum: '以下 ' + undated.length + ' 个项目暂缺确切起止月份，因此排在时间线最后。' +
                '在 js/data.js 中补齐 start / end 后重新生成，会自动归入对应年份，无需改动页面。'
        });
    }
    return stages;
}

/** 总体梳理：项目总数 / 时间跨度 / 发展脉络（全部由数据推导） */
function buildOverview(list, stages) {
    const total = list.length;
    const dated = list.filter((w) => startYM(w));
    const ms = dated.map(startYM).sort((a, b) => a - b);
    const years = uniq(ms.map((m) => Math.floor(m / 100))).sort((a, b) => a - b);
    const span = ms.length ? fmtYM(ms[0]) + ' – ' + fmtYM(ms[ms.length - 1]) : '待补';
    const spanSub = years.length
        ? '跨越 ' + years.length + ' 个年份：' + years.join('、')
        : '时间信息待补';
    const ongoingN = list.filter(isOngoing).length;
    const builtN = list.filter((w) => w.status === '已建成').length;
    const catN = uniq(list.map((w) => w.cat)).length;

    const bullets = [];
    const asc = dated.slice().sort((a, b) => startYM(a) - startYM(b));
    if (asc.length >= 2) {
        const f = asc[0], l = asc[asc.length - 1];
        bullets.push('起点是 ' + fmtYM(startYM(f)) + ' 的《' + f.title + '》（' + catLabel(f.cat) +
            '），当时的关键词是 ' + (f.tags || []).slice(0, 2).join('、') + '。');
        bullets.push('最新节点是 ' + fmtYM(startYM(l)) + ' 的《' + l.title + '》（' + catLabel(l.cat) +
            '），关键词转向 ' + (l.tags || []).slice(0, 2).join('、') + '。');
        const half = Math.ceil(asc.length / 2);
        const earlyCats = uniq(asc.slice(0, half).map((w) => w.cat));
        const lateCats = uniq(asc.slice(-half).map((w) => w.cat));
        const added = lateCats.filter((c) => earlyCats.indexOf(c) < 0);
        if (added.length) {
            bullets.push('实践范围由早期的 ' + earlyCats.map(catLabel).join('、') + '，逐步扩展到 ' +
                added.map(catLabel).join('、') + '，目前累计覆盖 ' +
                uniq(earlyCats.concat(lateCats)).map(catLabel).join('、') + ' 共 ' + catN + ' 个板块。');
        } else {
            bullets.push('实践范围稳定在 ' + lateCats.map(catLabel).join('、') +
                '，重心由单点项目逐步转向可复用的方法与系统。');
        }
    }
    bullets.push('当前状态分布：已建成 ' + builtN + ' 项、建设中 ' + ongoingN +
        ' 项、未建成（研究与概念）' + (total - builtN - ongoingN) + ' 项。');

    return { total, span, spanSub, ongoingN, builtN, catN, years, bullets, stageN: stages.length };
}

/* ---------- 子页面左侧边栏（镜像 index.html，仅链接前缀为 ../） ---------- */
const NAV_CATS = ['城市更新与建筑', '商业展示与美陈', '研究与工作坊'];
const ARCHIVE = '其他作品';

function subSidebar() {
    const counts = {};
    works.forEach((w) => { counts[w.cat] = (counts[w.cat] || 0) + 1; });

    const catItems = NAV_CATS.map((name) => {
        const c = catMeta[name];
        return `                    <li class="sb-cat" data-cat="${name}">
                        <div class="sb-item">
                            <a class="sb-link" href="../category/${c.slug}.html">
                                <span class="sb-ico" aria-hidden="true">${ICO[name]}</span>
                                <span class="sb-link-txt"><span class="sb-link-lb">${c.label}</span><span class="sb-count">${counts[name] || 0}</span></span>
                            </a>
                            <button type="button" class="sb-toggle" aria-expanded="false" aria-label="展开 ${c.label} 下的项目">＋</button>
                        </div>
                        <ul class="sb-sub"></ul>
                    </li>`;
    }).join('\n');

    return `    <!-- ============ 左侧导航边栏（磨砂玻璃 · 图标 / 文字两档） ============ -->
    <aside class="sidebar" id="sidebar">
        <div class="sb-inner">
            <a class="sb-brand" href="../index.html" aria-label="${BRAND}个人作品集 首页">
                <span class="sb-brand-txt">
                    <svg class="brand-logo" viewBox="2353 1434 1856 319" role="img" aria-label="${BRAND}" focusable="false"><g><path d="m2792.2,1514.29c42.18,0,76.5,34.32,76.5,76.5s-34.32,76.5-76.5,76.5-76.5-34.32-76.5-76.5,34.32-76.5,76.5-76.5m0-1c-42.8,0-77.5,34.7-77.5,77.5s34.7,77.5,77.5,77.5,77.5-34.7,77.5-77.5-34.7-77.5-77.5-77.5h0Z"/></g><g><path d="m2792.2,1514.29c42.18,0,76.5,34.32,76.5,76.5s-34.32,76.5-76.5,76.5-76.5-34.32-76.5-76.5,34.32-76.5,76.5-76.5m0-1c-42.8,0-77.5,34.7-77.5,77.5s34.7,77.5,77.5,77.5,77.5-34.7,77.5-77.5-34.7-77.5-77.5-77.5h0Z"/></g><g><g><polygon points="3642.2 1733.79 3642.2 1452.79 3708.42 1452.79 3814.7 1626.03 3814.7 1452.29 3987.7 1452.29 3987.7 1518.53 3880.7 1518.53 3880.7 1560.67 3987.7 1560.67 3987.7 1626.91 3880.7 1626.91 3880.7 1668.05 3987.7 1668.05 3987.7 1733.29 3814.67 1733.29 3708.2 1559.73 3708.2 1733.79 3642.2 1733.79"/><path d="m3987.2,1452.79v65.24h-107v43.14h107v65.24h-107v42.14h107v64.24h-172.24l-105.4-171.81-1.85-3.02v175.33h-65v-280h65.44l105.21,171.49,1.85,3.02v-175.01h172m1-1h-174v172.47l-105.5-171.97h-67v282h67v-172.79l105.5,171.97v.32h174v-66.24h-107v-40.14h107v-67.24h-107v-41.14h107v-67.24h0Z"/></g><g><rect x="3881.2" y="1519.03" width=".5" height="41.14"/><polygon points="3881.7 1519.03 3881.2 1519.03 3881.2 1560.17 3881.7 1560.17 3881.7 1519.03 3881.7 1519.03"/></g><g><rect x="3881.2" y="1627.41" width=".5" height="40.14"/><polygon points="3881.7 1627.41 3881.2 1627.41 3881.2 1667.55 3881.7 1667.55 3881.7 1627.41 3881.7 1627.41"/></g></g><g><rect x="3564.2" y="1452.29" width="66" height="281"/><path d="m3629.7,1452.79v280h-65v-280h65m1-1h-67v282h67v-282h0Z"/></g><g><polygon points="3485.06 1733.29 3431.2 1558.68 3377.33 1733.29 3311.37 1733.29 3398.06 1452.29 3464.33 1452.29 3551.02 1733.29 3485.06 1733.29"/><path d="m3463.96,1452.79l86.38,280h-64.91l-53.28-172.7-.96-3.1-.96,3.1-53.28,172.7h-64.91l86.38-280h65.52m.74-1h-67l-87,282h67l53.5-173.41,53.5,173.41h67l-87-282h0Z"/></g><g><path d="m4130.74,1733.29l-53.4-87.05h-9.64v87.05h-66v-281h98.52c53.48,0,96.98,43.5,96.98,96.98,0,38.62-22.88,73.53-58.29,88.94l-.53.23,58.18,94.85h-65.83Zm-63.04-141.62h33.97v-.19c22.2-.35,40.17-18.56,40.17-40.82s-17.97-40.48-40.17-40.83v-.15h-33.97v81.99Z"/><path d="m4100.22,1452.79c53.2,0,96.48,43.28,96.48,96.48,0,38.42-22.76,73.15-57.99,88.48l-1.05.46.6.98,57.42,93.6h-64.65l-53.11-86.57-.29-.48h-10.42v87.05h-65v-280h98.02m-33.02,139.38h34.97v-.2c22.24-.62,40.17-18.94,40.17-41.31s-17.93-40.71-40.17-41.32v-.16h-34.97v82.99m33.02-140.38h-99.02v282h67v-87.05h8.86l53.4,87.05h67l-58.35-95.12c34.48-15.01,58.59-49.39,58.59-89.4,0-53.84-43.64-97.48-97.48-97.48h0Zm-32.02,139.38v-80.99h32.97v.14c22.2.08,40.17,18.11,40.17,40.34s-17.97,40.24-40.17,40.33v.19h-32.97Z"/></g><g><path d="m2512.2,1741.79c-81.61,0-148-66.39-148-148s66.39-148,148-148c62.09,0,118.02,39.2,139.18,97.55l.48,1.33.46-1.33c20.62-59.54,76.83-99.54,139.88-99.54,55.15,0,105.36,30.34,131.06,79.18l.94,1.79v-71.97h66.22l106.78,174.06v-174.06h67v-.5h198.5v66.5h-66v214.5h-66v-214.5h-67.5v215h-66.22l-106.78-174.06v174.06h-66v-74.97l-.94,1.79c-25.69,48.84-75.91,79.18-131.06,79.18-62.08,0-118.01-39.2-139.17-97.54l-.48-1.33-.46,1.33c-20.63,59.53-76.84,99.53-139.89,99.53Zm0-227c-43.01,0-78,34.99-78,78s34.99,78,78,78c29.7,0,56.38-16.47,69.72-43h66.69l-.15-.62c-2.82-11.52-4.26-23.42-4.26-35.38,0-10.56,1.12-21.13,3.34-31.39l.13-.61h-64.78c-12.78-27.35-40.49-45-70.69-45Zm280-2c-43.01,0-78,34.99-78,78s34.99,78,78,78,78-34.99,78-78-34.99-78-78-78Z"/><path d="m2792.2,1444.29c54.96,0,105.01,30.24,130.61,78.92l1.89,3.58v-73.5h65.44l105.71,172.31,1.85,3.02v-175.33h67v-.5h197.5v65.5h-66v214.5h-65v-214.5h-68.5v215h-65.44l-105.71-172.31-1.85-3.02v175.33h-65v-76.5l-1.89,3.58c-25.61,48.68-75.65,78.92-130.61,78.92-30.9,0-60.49-9.46-85.56-27.34-24.53-17.5-42.91-41.66-53.14-69.87l-.96-2.65-.92,2.67c-20.56,59.33-76.58,99.2-139.42,99.2-39.4,0-76.44-15.34-104.3-43.2-27.86-27.86-43.2-64.9-43.2-104.3s15.34-76.44,43.2-104.3c27.86-27.86,64.9-43.2,104.3-43.2,30.9,0,60.49,9.46,85.57,27.35,24.54,17.51,42.91,41.67,53.14,69.88l.96,2.65.92-2.67c20.55-59.34,76.57-99.21,139.41-99.21m0,225c43.28,0,78.5-35.22,78.5-78.5s-35.22-78.5-78.5-78.5-78.5,35.22-78.5,78.5,35.22,78.5,78.5,78.5m-280,2c29.78,0,56.56-16.46,70.03-43h67.02l-.3-1.24c-2.81-11.48-4.24-23.34-4.24-35.26,0-10.53,1.12-21.06,3.33-31.29l.26-1.21h-65.08c-12.92-27.36-40.72-45-71.01-45-43.29,0-78.5,35.22-78.5,78.5s35.21,78.5,78.5,78.5m280-228c-64.98,0-120.22,41.74-140.35,99.88-20.7-57.09-75.42-97.88-139.65-97.88-82.01,0-148.5,66.49-148.5,148.5s66.49,148.5,148.5,148.5c64.98,0,120.22-41.74,140.36-99.87,20.7,57.08,75.41,97.87,139.64,97.87,57.08,0,106.65-32.21,131.5-79.45v73.45h67v-172.79l106,172.79h67v-215h66.5v214.5h67v-214.5h66v-67.5h-199.5v.5h-67v172.79l-106-172.79h-67v70.45c-24.85-47.24-74.42-79.45-131.5-79.45h0Zm0,225c-42.8,0-77.5-34.7-77.5-77.5s34.7-77.5,77.5-77.5,77.5,34.7,77.5,77.5-34.7,77.5-77.5,77.5h0Zm-280,2c-42.8,0-77.5-34.7-77.5-77.5s34.7-77.5,77.5-77.5c31.2,0,58.09,18.43,70.37,45h64.48c-2.19,10.15-3.35,20.69-3.35,31.5,0,12.23,1.48,24.12,4.27,35.5h-66.36c-12.69,25.49-39.01,43-69.41,43h0Z"/></g></svg>
                    <span class="brand-en">${BRAND_EN}</span>
<span class="brand-ver"><span class="brand-ver-num">0.12.1</span><span class="brand-ver-tag">（正式版）</span></span>
                </span>
            </a>
            <form class="sb-search" id="sbSearchForm" role="search" autocomplete="off">
                            <span class="sb-search-ico" aria-hidden="true"><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="8.2" cy="8.2" r="5"/><path d="M11.9 11.9 15.4 15.4"/></svg></span>
                            <input class="sb-search-input" id="sbSearchInput" type="search" placeholder="搜索作品" aria-label="搜索作品" autocomplete="off" spellcheck="false">
                            <button class="sb-search-clear" id="sbSearchClear" type="button" aria-label="清空搜索" hidden><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M5.4 5.4 12.6 12.6M12.6 5.4 5.4 12.6"/></svg></button>
                            <div class="sb-search-results" id="sbSearchResults" role="listbox" aria-label="搜索结果" hidden></div>
                        </form>
                                    <button type="button" class="sb-collapse" id="sbCollapse" aria-expanded="true"
                    aria-controls="sidebar" aria-label="收起导航栏" title="收起导航栏">
                <span class="sb-collapse-ico" aria-hidden="true"><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 4.4 6.8 9l4.2 4.6"/></svg></span>
                
            </button>

            <nav class="sb-group" aria-label="主导航">
                <p class="sb-group-title">主导航</p>
                <ul class="sb-list">
                    <li class="sb-item" data-nav="home">
                        <a class="sb-link" href="../index.html">
                            <span class="sb-ico" aria-hidden="true">${ICO.home}</span>
                            <span class="sb-link-txt"><span class="sb-link-lb">首页</span></span>
                        </a>
                    </li>
${catItems}
                    <li class="sb-item" data-cat="${esc(ARCHIVE)}" data-nav="archive">
                        <a class="sb-link" href="../category/${catMeta[ARCHIVE].slug}.html" title="全部项目时间线">
                            <span class="sb-ico" aria-hidden="true">${ICO[ARCHIVE]}</span>
                            <span class="sb-link-txt"><span class="sb-link-lb">档案</span><span class="sb-count">${works.length}</span></span>
                        </a>
                    </li>
                </ul>
            </nav>

            <nav class="sb-group" aria-label="辅助链接">
                <p class="sb-group-title">页面</p>
                <ul class="sb-list">
                    <li class="sb-item" data-nav="studio">
                        <a class="sb-link" href="../studio/index.html">
                            <span class="sb-ico" aria-hidden="true"><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7.2 3.5H4.6A2.1 2.1 0 0 0 2.5 5.6v7.8a2.1 2.1 0 0 0 2.1 2.1h7.8a2.1 2.1 0 0 0 2.1-2.1v-2.6"/><path d="M11.2 2.6h4.2v4.2"/><path d="M15.4 2.6 8.7 9.3"/></svg></span>
                            <span class="sb-link-txt"><span class="sb-link-lb">工作室</span></span>
                        </a>
                    </li>
                    <li class="sb-item" data-nav="about">
                        <a class="sb-link" href="../about.html">
                            <span class="sb-ico" aria-hidden="true">${ICO.about}</span>
                            <span class="sb-link-txt"><span class="sb-link-lb">空白</span></span>
                        </a>
                    </li>
                    <li class="sb-item" data-nav="contact">
                        <a class="sb-link" href="../contact.html">
                            <span class="sb-ico" aria-hidden="true">${ICO.contact}</span>
                            <span class="sb-link-txt"><span class="sb-link-lb">联系</span></span>
                        </a>
                    </li>
                    <li class="sb-item" data-nav="settings">
                        <a class="sb-link" href="#settings">
                            <span class="sb-ico" aria-hidden="true">${ICO.settings}</span>
                            <span class="sb-link-txt"><span class="sb-link-lb">设置</span></span>
                        </a>
                    </li>
                </ul>
            </nav>

            <div class="sb-foot">
                <p class="sb-group-title">联系</p>
                <ul class="sb-contact">
                    <li><a href="mailto:dallasliu2000@icloud.com">dallasliu2000@icloud.com</a></li>
                    <li><span>微信 liuyepeng_design</span></li>
                    <li><span>中国 · 北京 · 接受远程协作</span></li>
                </ul>
                <p class="sb-copy">© <span id="year"></span> ${BRAND}<br>保留所有权利</p>
            </div>

        </div>
    </aside>


    <!-- 回到顶部：独立于导航栏的悬浮按钮 -->
    <button type="button" class="back-top-fab" id="backTop" aria-label="回到顶部" title="回到顶部">
        <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 14.6V3.9"/><path d="M4.7 8.2 9 3.9l4.3 4.3"/></svg>
        <span class="back-top-fab-lb">回到顶部</span>
    </button>

    <!-- 分类飞出面板（桌面端悬停 / 聚焦展开） -->
    <div class="sb-flyout" id="sbFlyout" role="group" aria-label="项目快速导航">
        <div class="sb-flyout-inner" id="flyInner"></div>
    </div>

    <!-- 窄屏抽屉开关 + 遮罩 -->
    <button class="sb-menu-btn" id="sbMenuBtn" aria-label="打开导航" aria-expanded="false" aria-controls="sidebar">
        <span class="bars" aria-hidden="true">≡</span><span class="x" aria-hidden="true">✕</span>
    </button>

    <!-- 设置面板：从右侧滑出，左侧导航栏保持原样 -->
    <aside class="settings-panel" id="settingsPanel" aria-label="设置" aria-hidden="true">
        <div class="settings-head">
            <p class="settings-title">设置</p>
            <button type="button" class="settings-close" id="settingsClose" aria-label="关闭设置" title="关闭设置">
                <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M4.6 4.6l8.8 8.8M13.4 4.6l-8.8 8.8"/></svg>
            </button>
        </div>
        <div class="settings-body">
            <section class="settings-section">
                <p class="settings-section-title">导航栏</p>
                <div class="settings-row settings-row-stack">
                    <div class="settings-row-main">
                        <span class="settings-row-lb">样式</span>
                        <span class="settings-row-hint">左侧导航栏的四套版式，只影响这台设备</span>
                    </div>
                    <div class="settings-seg" id="navStyleSeg" role="group" aria-label="导航栏样式">
                        <button type="button" class="settings-seg-btn is-on" data-nav-style="standard">标准</button>
                        <button type="button" class="settings-seg-btn" data-nav-style="compact">紧凑</button>
                        <button type="button" class="settings-seg-btn" data-nav-style="minimal">极简</button>
                        <button type="button" class="settings-seg-btn" data-nav-style="float">悬浮</button>
                    </div>
                </div>
            </section>
            <section class="settings-section">
                <p class="settings-section-title">背景</p>
                <div class="bg-picker">
                    <button type="button" class="bg-arrow" id="bgPrev" aria-label="上一张">‹</button>
                    <div class="bg-track" id="bgTrack" role="listbox" aria-label="背景预设"></div>
                    <button type="button" class="bg-arrow" id="bgNext" aria-label="下一张">›</button>
                </div>
                <div class="bg-actions">
                    <p class="bg-current" id="bgCurrent">当前：云雾</p>
                    <button type="button" class="bg-apply" id="bgApply">应用这张</button>
                </div>
                <p class="settings-note">左右切换预览，选中的那张会描边高亮；点「应用这张」才生效，选择记在这台设备上。</p>
            </section>
                        <section class="settings-section">
                <p class="settings-section-title">卡片</p>
                <div class="settings-row">
                    <div class="settings-row-main">
                        <span class="settings-row-lb">透明度</span>
                        <span class="settings-row-hint">卡片与左侧导航栏共用，越往右越实</span>
                    </div>
                    <div class="settings-range-wrap">
                        <input class="settings-range" id="glassAlpha" type="range" min="0" max="100" step="1" value="55" aria-label="卡片与导航栏透明度" />
                        <span class="settings-range-val" id="glassAlphaVal">55%</span>
                    </div>
                </div>
                <div class="settings-row settings-row-stack">
                    <div class="settings-row-main">
                        <span class="settings-row-lb">模糊强度</span>
                        <span class="settings-row-hint">磨砂的虚化程度，从关到最重</span>
                    </div>
                    <div class="settings-seg" id="glassBlur" role="group" aria-label="模糊强度">
                        <button type="button" class="settings-seg-btn" data-blur="0">关</button>
                        <button type="button" class="settings-seg-btn" data-blur="10">轻</button>
                        <button type="button" class="settings-seg-btn is-on" data-blur="22">中</button>
                        <button type="button" class="settings-seg-btn" data-blur="34">重</button>
                        <button type="button" class="settings-seg-btn" data-blur="46">极重</button>
                    </div>
                </div>
                <div class="settings-row">
                    <div class="settings-row-main">
                        <span class="settings-row-lb">深色玻璃</span>
                        <span class="settings-row-hint">导航栏与卡片换成深色磨砂，文字自动转浅</span>
                    </div>
                    <button type="button" class="settings-switch" id="glassDarkSwitch" role="switch" aria-checked="false" aria-label="深色玻璃">
                        <span class="settings-switch-knob" aria-hidden="true"></span>
                    </button>
                </div>
            </section>
    <section class="settings-section">
        <p class="settings-section-title">反馈</p>
        <button type="button" class="settings-entry" id="feedbackEntry">
            <span class="settings-entry-lb">意见反馈</span>
            <span class="settings-entry-arrow" aria-hidden="true">›</span>
        </button>
    </section>
            <section class="settings-section">
                <p class="settings-section-title">关于</p>
                <button type="button" class="settings-entry" id="changelogEntry">
                    <span class="settings-entry-lb">更新日志</span>
                    <span class="settings-entry-arrow" aria-hidden="true">›</span>
                </button>
            </section>
<section class="settings-section">
                <p class="settings-section-title">开发者</p>
                <button type="button" class="settings-entry" id="devModeEntry">
                    <span class="settings-entry-lb">开发者模式</span>
                    <span class="settings-entry-arrow" aria-hidden="true">›</span>
                </button>
            </section>
        </div>
        <div class="settings-gate" id="settingsGate" hidden>
            <button type="button" class="settings-back" id="gateBack">← 返回设置</button>
            <form class="settings-gate-form" id="gateForm" novalidate>
            <p class="settings-title">开发者模式</p>
            <p class="settings-note">请输入密码后进入，仅用于开发调试。</p>
            <input class="settings-gate-input" id="gateInput" name="devpass" type="password" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="12" placeholder="密码" aria-label="开发者模式密码" />
            <p class="settings-gate-error" id="gateError" role="alert" hidden>密码不正确</p>
            <button type="submit" class="settings-gate-btn">进入</button>
            </form>
        </div>
        <div class="settings-fb" id="settingsFb" hidden>
            <button type="button" class="settings-back" id="fbBack">← 返回设置</button>
            <form class="settings-fb-form" id="fbForm" novalidate>
                <p class="settings-title">意见反馈</p>
                <p class="settings-note">看到问题、想加的功能、或任何想说的，都可以写在这里。</p>
                <label class="settings-fb-lb" for="fbType">类型</label>
                <select class="settings-fb-select" id="fbType">
                    <option value="bug">有问题 / 报错</option>
                    <option value="idea">想加的功能</option>
                    <option value="other">其它</option>
                </select>
                <label class="settings-fb-lb" for="fbText">内容</label>
                <textarea class="settings-gate-input settings-fb-text" id="fbText" rows="5" maxlength="1000" placeholder="具体说说…" aria-required="true"></textarea>
                <label class="settings-fb-lb" for="fbContact">联系方式（可不填）</label>
                <input class="settings-gate-input" id="fbContact" type="text" maxlength="80" autocomplete="off" placeholder="邮箱或微信，方便回复你" style="letter-spacing:0;font-size:.92rem">
                <p class="settings-gate-error" id="fbError" role="alert" hidden></p>
                <button type="submit" class="settings-gate-btn" id="fbSubmit">提交反馈</button>
                <p class="settings-fb-ok" id="fbOk" role="status" hidden></p>
            </form>
        </div>
                <div class="settings-cl" id="settingsCl" hidden>
            <button type="button" class="settings-back" id="clBack">← 返回设置</button>
            <p class="settings-title">更新日志</p>
            <p class="settings-note">每次推送到线上的改动，按时间倒序记在这里。</p>
            <div class="cl-list" id="clList"></div>
        </div>
        <div class="settings-dev" id="settingsDev" hidden>
            <div class="settings-dev-head">
                <button type="button" class="settings-back" id="devBack">← 返回设置</button>
                <p class="settings-title">开发者模式</p>
            </div>
            <div class="settings-dev-list" id="devList">
                    <div class="settings-row">
                    <div class="settings-row-main">
                    <span class="settings-row-lb">开发工具轮盘</span>
                    <span class="settings-row-hint">是否显示全局开发工具轮盘</span>
                </div>
                    <button type="button" class="settings-switch" id="devWheelSwitch" role="switch" aria-checked="false" aria-label="是否显示开发工具轮盘">
                    <span class="settings-switch-knob" aria-hidden="true"></span>
                </button>
                </div>
                <div class="settings-row">
                    <div class="settings-row-main">
                        <span class="settings-row-lb">后台入口</span>
                        <span class="settings-row-hint">是否在左侧导航栏显示后台管理</span>
                    </div>
                    <button type="button" class="settings-switch" id="devBackendSwitch" role="switch" aria-checked="false" aria-label="是否在左侧导航栏显示后台管理">
                        <span class="settings-switch-knob" aria-hidden="true"></span>
                    </button>
                </div>
                <p class="settings-note">开发者专用入口将在这里逐步加入。</p>
            </div>
        </div>
    </aside>
    <div class="sb-backdrop" id="sbBackdrop"></div>`;
}

function breadcrumb(parts) {
    const segs = parts.map((p) =>
        p.href ? `<a href="${attr(p.href)}">${esc(p.text)}</a>` : `<span class="current">${esc(p.text)}</span>`);
    return `    <nav class="breadcrumb" aria-label="面包屑">
        ${segs.join('<span class="sep">›</span>')}
    </nav>`;
}

const DEV_WHEEL = `<div class="dev-wheel" id="devWheel" hidden>
<div class="dev-wheel-ring" id="devWheelRing">
<button type="button" class="dev-wheel-item" data-tool="guides" role="menuitem">辅助线</button>
<button type="button" class="dev-wheel-item" data-tool="grid" role="menuitem">网格</button>
<button type="button" class="dev-wheel-item" data-tool="outline" role="menuitem">描边</button>
</div>
<button type="button" class="dev-wheel-toggle" id="devWheelToggle" aria-expanded="false" aria-label="开发工具轮盘" title="开发工具轮盘">
<svg viewBox="0 0 18 18" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
<circle cx="9" cy="9" r="2.2"></circle>
<path d="M9 1.8v2.2M9 14v2.2M1.8 9h2.2M14 9h2.2M3.9 3.9l1.6 1.6M12.5 12.5l1.6 1.6M12.5 5.5l1.6-1.6M3.9 14.1l1.6-1.6"></path>
</svg>
</button>
</div>`;

const SUB_SCRIPTS = `    <script src="../js/data.js?v=${DATA_V}"></script>
    <script src="../js/changelog.js?v=${CHANGELOG_V}"></script>
<script src="../js/nav.js?v=${NAV_V}"></script>
<script src="../js/nav-float.js?v=${CSS_V}"></script>
    <script src="../js/site.js?v=${SITE_V}"></script>
    <script src="../js/update-note.js?v=${UPDATE_V}"></script>
<script src="../js/m-shell.js?v=${CSS_V}"></script>`;

/* ---------- 分类目录页 ---------- */
function buildCategory(catKey, cat) {
    const list = works.filter((w) => w.cat === catKey);
    const cards = list.map((w) => {
        const tags = (w.tags || []).map((t) => `<span class="wc-tag">${esc(t)}</span>`).join('');
        const main = w.mainTitle || w.title;
        const sub = w.subTitle ? `<span class="work-card__subtitle">${esc(w.subTitle)}</span>` : '';
        const photo = ALBUMS[w.slug]?.[0];
        const thumb = photo
            ? `<img src="../${attr(photo.thumb)}" alt="${attr(w.title)}" loading="lazy" decoding="async">`
            : `<span class="type-cover"><b>${String(works.indexOf(w)+1).padStart(2,'0')}</b><span>${esc(w.loc || cat.label)}</span></span>`;
        return `        <a class="work-card cat-work" href="../project/${attr(w.slug)}.html">
            <span class="work-card__thumb">${thumb}</span>
            <span class="work-card__body">
                <span class="work-card__cat">${esc(cat.label || '')}</span>
                <span class="work-card__title">${esc(main)}</span>
                ${sub}
                <span class="cat-tags">${tags}</span>
            </span>
        </a>`;
    }).join('\n');

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${esc(cat.title)} · ${BRAND}作品集</title>
    <meta name="description" content="${attr(cat.desc)}">
    <meta name="theme-color" content="#F4F1E9">
    <link rel="icon" href="../images/favicon.svg" type="image/svg+xml">
    <link rel="stylesheet" href="../css/style.css?v=${CSS_V}">
    <link rel="stylesheet" href="../css/nav-float.css?v=${CSS_V}">
    <script>/* 首帧前同步侧栏状态，避免展开/收起闪一下 */
        (function(){try{document.documentElement.setAttribute('data-bg',localStorage.getItem('lpf.bg.preset')||'crease');}catch(e){}})();(function(){try{var c=document.documentElement.classList,d=localStorage.getItem('lpf.theme.dark')==='1';if(d)c.add('site-dark');if(d||localStorage.getItem('lpf.glass.dark')==='1')c.add('glass-dark');}catch(e){}})();(function(){try{
            var a=localStorage.getItem('lpf.glass.alpha');
            if(a===null){a=localStorage.getItem('lpf.card.alpha')||localStorage.getItem('lpf.nav.alpha');}
            var r=document.documentElement.style;
            if(a!==null){var n=Math.max(0,Math.min(100,Number(a)));r.setProperty('--card-alpha',(n/100).toFixed(2));r.setProperty('--nav-alpha',(n/100).toFixed(2));}
            var S=[0,10,22,34,46];var b=localStorage.getItem('lpf.glass.blur');var px=(b===null?22:Number(b));var idx=2,best=1e9;
            for(var i=0;i<S.length;i++){var d=Math.abs(S[i]-px);if(d<best){best=d;idx=i;}}
            var use=S[idx];var sat=(100+50*(use/46)).toFixed(0)+'%';
            r.setProperty('--card-blur',use+'px');r.setProperty('--nav-blur',use+'px');
            r.setProperty('--card-sat',sat);r.setProperty('--nav-sat',sat);
        }catch(e){}})();
try { if (localStorage.getItem('lpf.sb.collapsed') === '1' &&
            !window.matchMedia('(max-width: 1000px)').matches) {
            document.documentElement.classList.add('sb-collapsed');
        } } catch (e) {}
    </script>
</head>
<body class="subpage" data-base="../" data-cat="${esc(catKey)}">
${subSidebar()}
${breadcrumb([{ text: '首页', href: '../index.html' }, { text: cat.label }])}
    <main class="container sub-main">
        <header class="cat-hero">
            <span class="cat-no">${esc(cat.no)}</span>
            <h1 class="cat-title">${esc(cat.title)}</h1>
            <span class="cat-en">${esc(cat.en)}</span>
            <p class="cat-desc">${esc(cat.desc)}</p>
        </header>
        <div class="cat-cards">
${cards}
        </div>
    </main>
${DEV_WHEEL}
${SUB_SCRIPTS}
</body>
</html>`;
}

/* ---------- 档案页：全部项目的统一时间线 ---------- */
function arcItemHTML(w) {
    const c = catMeta[w.cat] || {};
    const points = (w.features || []).map((f) => `                                <li>${esc(f)}</li>`).join('\n');
    const tags = (w.tags || []).map((t) => `<li>${esc(t)}</li>`).join('');
    return `                <li class="arc-item">
                    <a class="arc-item-in" href="../project/${attr(w.slug)}.html" aria-label="${attr(w.title + ' — 查看项目详情')}">
                        <div class="arc-item-head">
                            <span class="arc-item-time">${esc(timeText(w))}</span>
                            ${statusBadge(w.status)}
                        </div>
                        <h3 class="arc-item-title">${esc(w.title)}</h3>
                        <p class="arc-item-tagline">${esc(w.tagline || '')}</p>
                        <p class="arc-item-plabel">关键内容与成果</p>
                        <ul class="arc-item-points">
${points}
                        </ul>
                        <div class="arc-item-foot">
                            <span class="arc-item-cat">${esc(c.label || w.cat)}</span>
                            <span class="arc-item-loc">${esc(w.loc || '')}</span>
                            <ul class="arc-item-tags">${tags}</ul>
                        </div>
                    </a>
                </li>`;
}

function buildArchive() {
    const list = works.slice();
    const stages = groupStages(list);
    const ov = buildOverview(list, stages);

    /* 总体梳理：四格数据 */
    const statDefs = [
        { num: String(ov.total), lbl: '项目总数', sub: '覆盖 ' + ov.catN + ' 个板块，含进行中与归档' },
        { num: ov.span, lbl: '时间跨度', sub: ov.spanSub },
        { num: String(ov.ongoingN), lbl: '进行中', sub: '已建成 ' + ov.builtN + ' 项' },
        { num: String(ov.stageN), lbl: '阶段分段', sub: '按时间由新到旧排列' },
    ];
    const stats = statDefs.map((s) => `                <div class="arc-stat">
                    <span class="arc-stat-num${s.num.length > 6 ? ' is-sm' : ''}">${esc(s.num)}</span>
                    <span class="arc-stat-lbl">${esc(s.lbl)}</span>
                    <span class="arc-stat-sub">${esc(s.sub)}</span>
                </div>`).join('\n');

    /* 阶段索引（锚点跳转） */
    const index = stages.map((s) => `                    <li><a href="#${attr(s.id)}">${esc(stageTitle(s))}<span class="arc-idx-n">${s.items.length}</span></a></li>`).join('\n');

    /* 阶段分段 */
    const blocks = stages.map((s) => `        <section class="arc-stage" id="${attr(s.id)}" aria-labelledby="${attr(s.id)}-t">
            <header class="arc-stage-head">
                <span class="arc-stage-no">${esc(s.no)}</span>
                <h2 class="arc-stage-title" id="${attr(s.id)}-t">${esc(stageTitle(s))}</h2>
                <span class="arc-stage-en">${esc(s.en)}</span>
                <p class="arc-stage-sum">${esc(s.sum)}</p>
            </header>
            <ol class="arc-list">
${s.items.map(arcItemHTML).join('\n')}
            </ol>
        </section>`).join('\n');

    const heroDesc = '全部 ' + ov.total + ' 个项目的统一档案：按时间由新到旧排列，进行中的项目置顶标注。' +
        '每个条目包含起止时间、一句话定位、关键内容与成果、所属板块与标签，并按年份分段附阶段概述。';

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>档案 · ${BRAND}作品集</title>
    <meta name="description" content="全部 ${ov.total} 个项目的统一时间线档案，按时间由新到旧排列并分段梳理。">
    <meta name="theme-color" content="#F4F1E9">
    <link rel="icon" href="../images/favicon.svg" type="image/svg+xml">
    <link rel="stylesheet" href="../css/style.css?v=${CSS_V}">
    <link rel="stylesheet" href="../css/nav-float.css?v=${CSS_V}">
    <script>/* 首帧前同步侧栏状态，避免展开/收起闪一下 */
        (function(){try{document.documentElement.setAttribute('data-bg',localStorage.getItem('lpf.bg.preset')||'crease');}catch(e){}})();(function(){try{var c=document.documentElement.classList,d=localStorage.getItem('lpf.theme.dark')==='1';if(d)c.add('site-dark');if(d||localStorage.getItem('lpf.glass.dark')==='1')c.add('glass-dark');}catch(e){}})();
try { if (localStorage.getItem('lpf.sb.collapsed') === '1' &&
            !window.matchMedia('(max-width: 1000px)').matches) {
            document.documentElement.classList.add('sb-collapsed');
        } } catch (e) {}
    </script>
</head>
<body class="subpage" data-base="../" data-cat="${esc(ARCHIVE)}" data-nav="archive">
${subSidebar()}
${breadcrumb([{ text: '首页', href: '../index.html' }, { text: '档案' }])}
    <main class="container sub-main">
        <header class="cat-hero">
            <span class="cat-no">ARCHIVE · 档案</span>
            <h1 class="cat-title">档案</h1>
            <span class="cat-en">Archive · Complete Timeline</span>
            <p class="cat-desc">${esc(heroDesc)}</p>
        </header>

        <section class="arc-summary" aria-labelledby="arc-sum-t">
            <h2 class="arc-h2" id="arc-sum-t">总体梳理</h2>
            <div class="arc-stats">
${stats}
            </div>
            <div class="arc-note">
                <h3>发展脉络与主要变化</h3>
                <ol>
${ov.bullets.map((b) => `                    <li>${esc(b)}</li>`).join('\n')}
                </ol>
            </div>
        </section>

        <nav class="arc-index" aria-label="阶段快速跳转">
            <ul>
${index}
            </ul>
        </nav>

${blocks}
    </main>
${DEV_WHEEL}
${SUB_SCRIPTS}
</body>
</html>`;
}

function stageTitle(s) {
    if (s.id === 'stage-ongoing') return '进行中';
    if (s.id === 'stage-tbd') return '时间待补';
    return s.no + ' 年';
}

/* ---------- 项目详情页 ---------- */
/* 图集清单在 main() 里生成、buildProject 里要用，所以放在模块作用域 */
let ALBUMS = {};

function buildProject(w) {
    const cat = catMeta[w.cat] || { slug: catMeta[ARCHIVE].slug, label: catMeta[ARCHIVE].label, title: catMeta[ARCHIVE].title };
    const list = works.filter((x) => x.cat === w.cat);
    const i = list.findIndex((x) => x.slug === w.slug);
    const n = list.length;
    const prev = list[(i - 1 + n) % n];
    const next = list[(i + 1) % n];
    const statusText = w.status || '状态未注明';
    const descText = w.desc || '项目详细介绍与案例资料正在整理中。';
    const photos = ALBUMS[w.slug] || [];
    const imageLink = (item,i) => `<a class="project-hero-link" href="../album.html?slug=${attr(w.slug)}#i=${i}" aria-label="查看${attr(w.title)}的第${i+1}张图片"><img src="../${attr(item.src)}" alt="${attr(item.caption)}" ${i?'loading="lazy"':''}></a>`;
    const gallery = photos.slice(1).map((item,i)=>`<figure>${imageLink(item,i+1)}</figure>`).join('\n');
    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${esc(w.title)} · ${BRAND}作品集</title>
    <meta name="description" content="${attr(w.title)} — ${attr(cat.label)}。${attr(descText)}">
    <meta name="theme-color" content="#F4F1E9">
    <link rel="icon" href="../images/favicon.svg" type="image/svg+xml">
    <link rel="stylesheet" href="../css/style.css?v=${CSS_V}">
    <link rel="stylesheet" href="../css/nav-float.css?v=${CSS_V}">
    <script>/* 首帧前同步侧栏状态，避免展开/收起闪一下 */
        (function(){try{document.documentElement.setAttribute('data-bg',localStorage.getItem('lpf.bg.preset')||'crease');}catch(e){}})();(function(){try{var c=document.documentElement.classList,d=localStorage.getItem('lpf.theme.dark')==='1';if(d)c.add('site-dark');if(d||localStorage.getItem('lpf.glass.dark')==='1')c.add('glass-dark');}catch(e){}})();
try { if (localStorage.getItem('lpf.sb.collapsed') === '1' &&
            !window.matchMedia('(max-width: 1000px)').matches) {
            document.documentElement.classList.add('sb-collapsed');
        } } catch (e) {}
    </script>
</head>
<body class="subpage" data-base="../" data-cat="${esc((catMeta[w.cat] || catMeta[ARCHIVE]).title)}">
${subSidebar()}
${breadcrumb([
        { text: '首页', href: '../index.html' },
        { text: cat.label, href: `../category/${cat.slug}.html` },
        { text: w.title },
    ])}
    <main class="container sub-main">
        <header class="project-head">
            <span class="project-cat">${esc(cat.label)}</span>
            <h1 class="project-title">${esc(w.title)}</h1>
            <div class="project-meta">
                <span>${esc(w.loc || '')}</span>
                ${statusBadge(w.status)}
            </div>
        </header>
        ${photos.length ? `<figure class="project-hero" data-album="1">${imageLink(photos[0],0)}</figure>` : ''}
        <div class="project-body">
            <div>
                <p class="project-desc">${esc(descText)}</p>
                ${gallery ? `<section class="project-gallery" aria-label="项目图集">${gallery}</section>` : ''}
                ${w.features?.length ? `<ul class="project-features">${w.features.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul>` : ''}
            </div>
            <aside class="project-info">
                <h2>项目资料</h2>
                <dl>
                    <dt>项目名称</dt><dd>${esc(w.title)}</dd>
                    <dt>所属板块</dt><dd>${esc(cat.title)}</dd>
                    <dt>项目地点</dt><dd>${esc(w.loc || '—')}</dd>
                    <dt>项目状态</dt><dd>${esc(statusText)}</dd>
                </dl>

            </aside>
        </div>
        <nav class="project-nav" aria-label="项目切换">
            <a class="prev" href="../project/${attr(prev.slug)}.html">← 上一项目</a>
            <a class="back" href="../category/${attr(cat.slug)}.html">返回目录</a>
            <a class="next" href="../project/${attr(next.slug)}.html">下一项目 →</a>
        </nav>
    </main>
${DEV_WHEEL}
${SUB_SCRIPTS}
</body>
</html>`;
}

/* ---------- 执行 ---------- */
/* 首页 index.html 是手写维护文件，build 不会整体重写它，
   但其 <link>/<script> 的 ?v= 版本号若不同步，线上就会命中边缘缓存的旧 CSS/JS。
   这里只做“版本号对齐”——保留首页所有手工内容，仅替换已知的 ?v= 查询串。 */
function syncIndexVersions() {
    const idx = path.join(ROOT, 'index.html');
    if (!fs.existsSync(idx)) return;
    let html = fs.readFileSync(idx, 'utf8');
    const map = [
        [/css\/style\.css\?v=\d+/g, 'css/style.css?v=' + CSS_V],
        [/css\/nav-float\.css\?v=\d+/g, 'css/nav-float.css?v=' + CSS_V],
        [/js\/m-shell\.js\?v=\d+/g, 'js/m-shell.js?v=' + CSS_V],
        [/js\/data\.js\?v=\d+/g, 'js/data.js?v=' + DATA_V],
        [/js\/nav\.js\?v=\d+/g, 'js/nav.js?v=' + NAV_V],
        [/js\/nav-float\.js\?v=\d+/g, 'js/nav-float.js?v=' + CSS_V],
        [/js\/changelog\.js\?v=\d+/g, 'js/changelog.js?v=' + CHANGELOG_V],
        [/js\/bg\.js\?v=\d+/g, 'js/bg.js?v=' + BG_V],
        [/js\/ascii-bg\.js\?v=\d+/g, 'js/ascii-bg.js?v=' + ASCII_V],
        [/js\/albums\.js\?v=\d+/g, 'js/albums.js?v=' + ALBUM_V],
        [/js\/showcase\.js\?v=\d+/g, 'js/showcase.js?v=' + SHOW_V],
    ];
    let changed = 0;
    map.forEach(([re, repl]) => {
        if (re.test(html)) { html = html.replace(re, repl); changed++; }
    });
    fs.writeFileSync(idx, html, 'utf8');
    console.log('同步首页资源版本号: ' + changed + ' 处 (css=' + CSS_V + ', data=' + DATA_V + ', nav=' + NAV_V + ')');
}

/* about / contact 也是手写页，同样只对齐 ?v= 版本号，避免长期漏同步导致命中旧缓存 */
function syncStaticVersions() {
    const map = [
        [/css\/style\.css\?v=\d+/g, 'css/style.css?v=' + CSS_V],
        [/css\/nav-float\.css\?v=\d+/g, 'css/nav-float.css?v=' + CSS_V],
        [/js\/data\.js\?v=\d+/g, 'js/data.js?v=' + DATA_V],
        [/js\/nav\.js\?v=\d+/g, 'js/nav.js?v=' + NAV_V],
        [/js\/nav-float\.js\?v=\d+/g, 'js/nav-float.js?v=' + CSS_V],
        [/js\/changelog\.js\?v=\d+/g, 'js/changelog.js?v=' + CHANGELOG_V],
        [/js\/m-shell\.js\?v=\d+/g, 'js/m-shell.js?v=' + CSS_V],
        [/js\/site\.js\?v=\d+/g, 'js/site.js?v=' + SITE_V],
        [/js\/albums\.js\?v=\d+/g, 'js/albums.js?v=' + ALBUM_V],
    ];
    ['about.html', 'contact.html', 'admin.html', 'album.html'].forEach((name) => {
        const p = path.join(ROOT, name);
        if (!fs.existsSync(p)) return;
        let html = fs.readFileSync(p, 'utf8');
        const bom = html.charCodeAt(0) === 0xFEFF ? '\uFEFF' : '';
        if (bom) html = html.slice(1);
        let n = 0;
        map.forEach(([re, repl]) => {
            if (re.test(html)) { html = html.replace(re, repl); n++; }
        });
        fs.writeFileSync(p, bom + html, 'utf8');
        console.log('同步 ' + name + ' 资源版本号: ' + n + ' 处');
    });
}

function main() {
    ALBUMS = buildAlbums();
    const landing = path.join(ROOT,'studio','index.html');
    const cards = studio.map(({slug,title,loc})=>{
        const list = ALBUMS[slug];
        return `<a href="../album.html?slug=${attr(slug)}&amp;from=studio"><img src="../${attr(list[0].src)}" alt="${attr(title)}" loading="lazy"><small>${esc(loc)}　/　${list.length} 张</small><br>${esc(title)} ↗</a>`;
    }).join('\n');
    const doc = fs.readFileSync(landing,'utf8');
    fs.writeFileSync(landing,doc.replace(/<!-- selected -->[\s\S]*?<!-- end selected -->/,()=>`<!-- selected -->\n<section><small>SELECTED PROJECTS　/　精选项目</small><div class="gallery">${cards}</div></section>\n<!-- end selected -->`));
    syncIndexVersions();
    syncStaticVersions();
    const catDir = path.join(ROOT, 'category');
    const projDir = path.join(ROOT, 'project');
    fs.mkdirSync(catDir, { recursive: true });
    fs.mkdirSync(projDir, { recursive: true });
    let count = 0;
    Object.keys(catMeta).filter((k) => NAV_CATS.includes(k) || k === ARCHIVE).forEach((catKey) => {
        const cat = catMeta[catKey];
        if (catKey === ARCHIVE) {
            fs.writeFileSync(path.join(catDir, cat.slug + '.html'), buildArchive(), 'utf8');
            count++;
            console.log('生成档案页: category/' + cat.slug + '.html  （时间线，全部 ' + works.length + ' 项）');
            return;
        }
        fs.writeFileSync(path.join(catDir, cat.slug + '.html'), buildCategory(catKey, cat), 'utf8');
        count++;
        console.log('生成分类页: category/' + cat.slug + '.html  (' + cat.label + '，' + works.filter((w) => w.cat === catKey).length + ' 项)');
    });
    works.forEach((w) => {
        fs.writeFileSync(path.join(projDir, w.slug + '.html'), buildProject(w), 'utf8');
        count++;
        console.log('生成详情页: project/' + w.slug + '.html  (' + w.title + ')');
    });
    console.log('\n完成：共生成 ' + count + ' 个页面。');
}
/* 直接执行 node build-pages.js 时生成页面；被 require 时只导出逻辑，便于测试 */
if (require.main === module) main();
module.exports = {
    main: main, buildArchive: buildArchive,
    ym: ym, startYM: startYM, endYM: endYM, fmtYM: fmtYM,
    isOngoing: isOngoing, timeText: timeText,
    sortWorks: sortWorks, groupStages: groupStages, buildOverview: buildOverview, stageTitle: stageTitle,
};
