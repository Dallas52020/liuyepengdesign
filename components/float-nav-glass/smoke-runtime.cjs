/* 运行时冒烟：把真实的 js/nav-glass.js 放进 jsdom 里跑一遍，
   验证 React + Glisse 能在「悬浮版式」下挂载、并让原生侧栏让位。 */
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const bundle = fs.readFileSync(path.resolve(__dirname,'../../portfolio/js/nav-glass.js'), 'utf8');
const site = path.resolve(__dirname,'../../portfolio');

function sidebarHTML() {
  const doc = new JSDOM(fs.readFileSync(path.join(site,'index.html'),'utf8')).window.document;
  const sidebar = doc.querySelector('#sidebar');
  sidebar.querySelector('[data-nav="home"]').classList.add('is-active');
  return sidebar.outerHTML;
}

const vc = new VirtualConsole();
const errors = [];
vc.on('jsdomError', (e) => errors.push('jsdomError: ' + e.message));
vc.on('error', (...a) => errors.push('console.error: ' + a.join(' ')));

const dom = new JSDOM(`<!doctype html><html lang="zh-CN"><head></head><body data-base="">${sidebarHTML()}</body></html>`, {
  url: 'http://127.0.0.1:8080/index.html',
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  virtualConsole: vc,
});
const w = dom.window;

// jsdom 缺的能力，按真实浏览器行为补最小实现
w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
w.HTMLCanvasElement.prototype.getContext = w.HTMLCanvasElement.prototype.getContext || function () { return null; };
w.matchMedia = w.matchMedia || function () {
  return { matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} };
};
Object.defineProperty(w, 'innerWidth', { value: 1440, configurable: true });

w.SITE_WORKS = [
  { slug: 'p1', title: '松阳茶室', loc: '浙江 松阳', cat: 'city', status: '已建成' },
  { slug: 'p2', title: '嘉兴品牌中心', loc: '浙江 嘉兴', cat: 'commercial', status: '建设中' },
  { slug: 'p3', title: '字体实验', loc: '杭州', cat: 'brand', status: '推进中' },
];
w.SITE_CAT = {
  city: { label: '城市建筑', title: '城市与建筑', no: '01', slug: 'city' },
  commercial: { label: '商业展示', title: '商业与展示', no: '02', slug: 'commercial' },
  brand: { label: '品牌视觉', title: '品牌与视觉', no: '03', slug: 'brand' },
};

const fails = [];
const ok = (c, m) => { if (!c) fails.push(m); else console.log('  ok  ' + m); };

// 悬浮版式 → 导航脚本应挂载
w.document.documentElement.setAttribute('data-nav', 'float');
const s = w.document.createElement('script');
s.textContent = bundle;
w.document.body.appendChild(s);
setTimeout(async () => {
  const html = w.document.documentElement;
  ok(!!w.__LPFNavGlass, '脚本暴露 window.__LPFNavGlass');
  ok(html.hasAttribute('data-glass-nav'), '悬浮版式下打了 data-glass-nav（原生侧栏让位）');
  const root = w.document.querySelector('.lpf-root');
  ok(!!root, 'React 面板已挂载到页面');
  ok(!!w.document.querySelector('.lpf-panel'), '渲染出玻璃面板');
  ok(!!w.document.querySelector('.lpf-brand'), '面板里带品牌区');
  const rows = w.document.querySelectorAll('.lpf-row');
  ok(rows.length === 8, '首页八个导航入口，设置按钮独立');
  ok(!!w.document.querySelector('.lpf-setbtn'), '独立设置按钮');
  ok(!!w.document.querySelector('.lpf-row[href="contact.html"]'), '联系页链接');
  ok(!!w.document.querySelector('.lpf-row.is-active .lpf-pill--cursor'), '当前页高亮');
  w.document.querySelector('.lpf-searchbtn')?.click();
  await new Promise(resolve=>setTimeout(resolve,100));
  ok(!!w.document.querySelector('.lpf-search input'), '点击搜索后显示输入框');
  ok(!!w.document.getElementById('lpf-nav-glass-css'), '样式已注入');
  ok(w.document.querySelector('.sidebar').classList.contains('is-glass-react'), '原生侧栏标记为被接管');

  // 切回标准版式 → 应该卸载并撤回接管标记
  html.setAttribute('data-nav', 'standard');
  setTimeout(() => {
    ok(!w.__LPFNavGlass || !w.document.querySelector('.lpf-root'), '切回标准版式后 React 面板已卸载');
    ok(!html.hasAttribute('data-glass-nav'), '标准版式下没有 data-glass-nav');
    const realErrors = errors.filter((e) => !/Not implemented|Could not parse CSS|Error: Not implemented/.test(e));
    ok(realErrors.length === 0, '运行期无报错（' + realErrors.slice(0, 3).join(' | ') + '）');
    if (fails.length) {
      console.log('\nFAIL x' + fails.length);
      fails.forEach((f) => console.log('  - ' + f));
      process.exit(1);
    }
    console.log('\nPASS · 悬浮导航运行时冒烟通过');
    process.exit(0);
  }, 120);
}, 120);
