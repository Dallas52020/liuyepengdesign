const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = __dirname;
const PORT = Number(process.argv[2] || 8080);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

/* ---------- 数据双源回写：js/data.js（单引号）与 js/main.js（双引号） ---------- */
const SOURCES = [
  { file: 'js/data.js', quote: "'" },
  { file: 'js/main.js', quote: '"' },
];

/* ---------- 反馈：本地收集，后台管理页统一查看 ---------- */
const FB_FILE = path.join(ROOT, 'feedback.json');
const FB_TYPES = { bug: '有问题 / 报错', idea: '想加的功能', other: '其它' };

function readFeedback() {
  try {
    const arr = JSON.parse(fs.readFileSync(FB_FILE, 'utf8'));
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}
function writeFeedback(list) {
  fs.writeFileSync(FB_FILE, JSON.stringify(list, null, 2), 'utf8');
}
function readBody(req, done) {
  let raw = '';
  let tooBig = false;
  req.on('data', (c) => {
    raw += c;
    if (raw.length > 256 * 1024) { tooBig = true; req.destroy(); }
  });
  req.on('end', () => {
    if (tooBig) return done(new Error('too big'));
    let payload;
    try { payload = JSON.parse(raw || '{}'); }
    catch (e) { return done(new Error('bad json')); }
    done(null, payload);
  });
}
function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function quoteStr(v, q) {
  const s = String(v == null ? '' : v);
  const escaped = s.replace(/\\/g, '\\\\').replace(new RegExp(escRe(q), 'g'), '\\' + q).replace(/\r?\n/g, '\\n');
  return q + escaped + q;
}

function findBlock(text, slug, q) {
  const head = new RegExp('slug:\\s*' + escRe(q) + escRe(slug) + escRe(q));
  const m = text.match(head);
  if (!m) return null;
  const start = m.index;
  const afterHead = start + m[0].length;
  const rest = text.slice(afterHead);
  const nextRe = new RegExp('\\bslug:\\s*' + escRe(q));
  const nextM = rest.match(nextRe);
  const end = nextM ? afterHead + nextM.index : text.length;
  return { start, end };
}

function setStringField(block, key, value, q) {
  const re = new RegExp('(\\b' + key + ':\\s*)(?:\'[^\']*\'|"[^"]*"|null)');
  if (!re.test(block)) return { block, hit: false };
  return { block: block.replace(re, '$1' + quoteStr(value, q)), hit: true };
}

function setNumberField(block, key, value) {
  const re = new RegExp('(\\b' + key + ':\\s*)(\\d+|null)');
  if (!re.test(block)) return { block, hit: false };
  return { block: block.replace(re, '$1' + value), hit: true };
}

function setTagsField(block, tags, q) {
  const re = /(\btags:\s*)\[[^\]]*\]/;
  if (!re.test(block)) return { block, hit: false };
  const inner = tags.map(function (t) { return quoteStr(t, q); }).join(', ');
  return { block: block.replace(re, '$1[' + inner + ']'), hit: true };
}

function applyPatch(fileRel, q, slug, f) {
  const full = path.join(ROOT, fileRel);
  let text = fs.readFileSync(full, 'utf8');
  const bom = text.charCodeAt(0) === 0xFEFF ? '\uFEFF' : '';
  if (bom) text = text.slice(1);

  const blk = findBlock(text, slug, q);
  if (!blk) return { file: fileRel, ok: false, reason: 'slug not found' };

  let body = text.slice(blk.start, blk.end);
  const hits = [];

  ['title', 'mainTitle', 'subTitle', 'cat', 'loc', 'status', 'tagline', 'desc'].forEach(function (key) {
    if (!(key in f)) return;
    const r = setStringField(body, key, f[key], q);
    body = r.block;
    if (r.hit) hits.push(key);
  });

  if (f.tags && Array.isArray(f.tags)) {
    const r = setTagsField(body, f.tags, q);
    body = r.block;
    if (r.hit) hits.push('tags');
  }

  if (f.year && /^\d{4}$/.test(String(f.year))) {
    const y = String(f.year);
    const mStart = body.match(/\bstart:\s*(\d{6})/);
    const mPeriod = body.match(/\bperiod:\s*(\d{8})/);
    if (mStart) {
      const rs = setNumberField(body, 'start', y + mStart[1].slice(4));
      body = rs.block;
      if (rs.hit) hits.push('start');
    }
    if (mPeriod) {
      const rp = setNumberField(body, 'period', y + mPeriod[1].slice(4));
      body = rp.block;
      if (rp.hit) hits.push('period');
    }
  }

  const next = text.slice(0, blk.start) + body + text.slice(blk.end);
  fs.writeFileSync(full, bom + next, 'utf8');
  return { file: fileRel, ok: true, hits: hits };
}

function handleSave(payload, cb) {
  try {
    const slug = String(payload.slug || '');
    const fields = payload.fields || {};
    if (!slug) return cb(null, { ok: false, error: 'missing slug' });

    const results = SOURCES.map(function (src) {
      try { return applyPatch(src.file, src.quote, slug, fields); }
      catch (e) { return { file: src.file, ok: false, reason: String(e && e.message) }; }
    });
    const ok = results.every(function (r) { return r.ok; });
    let rebuilt = false;
    let rebuildError = null;
    if (ok) {
      try {
        execFileSync(process.execPath, ['build-pages.js'], { cwd: ROOT, stdio: 'ignore', timeout: 60000 });
        execFileSync(process.execPath, ['_sync.mjs'], { cwd: ROOT, stdio: 'ignore', timeout: 60000 });
        rebuilt = true;
      } catch (e) {
        rebuildError = String((e && e.message) || e);
      }
    }
    cb(null, { ok: ok, results: results, rebuilt: rebuilt, rebuildError: rebuildError });
  } catch (e) {
    cb(e);
  }
}

/* ---------- 新建作品：插到两条数据源 works 数组的最前面 ---------- */
function dataBlock(f, q, eol) {
    const s = (v) => (v == null || v === '' ? 'null' : quoteStr(v, q));
    const year = String(f.year || new Date().getFullYear());
    const tags = (f.tags || []).map((t) => quoteStr(t, q)).join(', ');
    const L = [];
    L.push('        {');
    L.push('            slug: ' + quoteStr(f.slug, q) + ',');
    L.push('            title: ' + s(f.title) + ',');
    L.push('            mainTitle: ' + s(f.mainTitle) + ', subTitle: ' + s(f.subTitle) + ',');
    L.push('            loc: ' + s(f.loc) + ',');
    L.push('            status: ' + s(f.status) + ',');
    L.push('            cat: ' + s(f.cat) + ',');
    L.push('            recent: false,');
    L.push('            period: ' + Number(year + '0101') + ', start: ' + Number(year + '01') + ', end: null,');
    L.push('            tagline: ' + s(f.tagline) + ',');
    L.push('            tags: [' + tags + '],');
    L.push('            features: [],');
    L.push('            desc: ' + s(f.desc));
    L.push('        },');
    return L.join(eol) + eol;
}

function mainBlock(f, q, eol) {
    const s = (v) => (v == null || v === '' ? 'null' : quoteStr(v, q));
    const year = String(f.year || new Date().getFullYear());
    const tags = (f.tags || []).map((t) => quoteStr(t, q)).join(', ');
    const L = [];
    L.push('    {');
    L.push('        slug: ' + quoteStr(f.slug, q) + ', title: ' + s(f.title) + ', mainTitle: ' + s(f.mainTitle) + ', subTitle: ' + s(f.subTitle) + ', loc: ' + s(f.loc) + ', status: ' + s(f.status) + ',');
    L.push('        cat: ' + s(f.cat) + ', recent: false, period: ' + Number(year + '0101') + ', start: ' + Number(year + '01') + ', end: null,');
    L.push('        tagline: ' + s(f.tagline) + ',');
    L.push('        tags: [' + tags + '],');
    L.push('        features: [],');
    L.push('        desc: ' + s(f.desc));
    L.push('    },');
    return L.join(eol) + eol;
}

function insertWork(fileRel, q, f) {
    const full = path.join(ROOT, fileRel);
    let text = fs.readFileSync(full, 'utf8');
    const b = text.charCodeAt(0) === 0xFEFF ? '\uFEFF' : '';
    if (b) text = text.slice(1);
    const eol = text.indexOf('\r\n') >= 0 ? '\r\n' : '\n';
    const isMain = fileRel.endsWith('main.js');
    const anchor = isMain ? /const works = \[/ : /var works = \[/;
    const m = text.match(anchor);
    if (!m) return { file: fileRel, ok: false, reason: 'works array anchor not found' };
    const block = isMain ? mainBlock(f, q, eol) : dataBlock(f, q, eol);
    const at = m.index + m[0].length;
    const next = text.slice(0, at) + block + text.slice(at);
    fs.writeFileSync(full, b + next, 'utf8');
    return { file: fileRel, ok: true };
}

function slugExists(slug) {
    return SOURCES.some(function (src) {
        try {
            const text = fs.readFileSync(path.join(ROOT, src.file), 'utf8');
            return text.indexOf('slug: ' + quoteStr(slug, src.quote)) >= 0;
        } catch (e) { return true; }
    });
}

function handleCreate(payload, cb) {
    try {
        const fields = payload.fields || {};
        const slug = String(fields.slug || payload.slug || '').trim();
        if (!/^[a-z0-9][a-z0-9-]{1,60}$/.test(slug)) {
            return cb(null, { ok: false, error: 'slug 只能用英文小写字母、数字和短横线，2-61 位' });
        }
        if (slugExists(slug)) return cb(null, { ok: false, error: 'slug 已存在：' + slug });
        if (!String(fields.mainTitle || '').trim()) return cb(null, { ok: false, error: '请先填大标题' });
        if (!String(fields.cat || '').trim()) return cb(null, { ok: false, error: '请先选分类' });
        if (!/^\d{4}$/.test(String(fields.year || ''))) return cb(null, { ok: false, error: '年份要是四位数字' });

        const f = {
            slug: slug,
            title: String(fields.mainTitle).trim(),
            mainTitle: String(fields.mainTitle).trim(),
            subTitle: String(fields.subTitle || '').trim(),
            cat: String(fields.cat).trim(),
            year: String(fields.year),
            status: String(fields.status || '').trim() || null,
            loc: String(fields.loc || '').trim() || null,
            tagline: String(fields.tagline || '').trim(),
            desc: String(fields.desc || '').trim(),
            tags: Array.isArray(fields.tags) ? fields.tags : [],
        };

        const results = SOURCES.map(function (src) {
            try { return insertWork(src.file, src.quote, f); }
            catch (e) { return { file: src.file, ok: false, reason: String(e && e.message) }; }
        });
        const ok = results.every(function (r) { return r.ok; });
        let rebuilt = false;
        let rebuildError = null;
        if (ok) {
            try {
                execFileSync(process.execPath, ['build-pages.js'], { cwd: ROOT, stdio: 'ignore', timeout: 60000 });
                execFileSync(process.execPath, ['_sync.mjs'], { cwd: ROOT, stdio: 'ignore', timeout: 60000 });
                rebuilt = true;
            } catch (e) {
                rebuildError = String((e && e.message) || e);
            }
        }
        cb(null, { ok: ok, slug: slug, results: results, rebuilt: rebuilt, rebuildError: rebuildError });
    } catch (e) {
        cb(e);
    }
}

/* ---------- 静态文件 ---------- */
function serveStatic(urlPath, res) {
  let p = urlPath === '/' ? '/index.html' : urlPath;
  const filePath = path.normalize(path.join(ROOT, p));
  if (!filePath.startsWith(ROOT)) { res.writeHead(403); return res.end('forbidden'); }
  fs.readFile(filePath, (err, buf) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 not found: ' + p);
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    if (path.extname(filePath)==='.html') {
      return res.end(buf.toString('utf8').replace('<head>', '<head><meta name="local-feedback" content="enabled">'));
    }
    res.end(buf);
  });
}

const server = http.createServer((req, res) => {
  let urlPath;
  try {
    urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  } catch {
    res.writeHead(400); return res.end('bad url');
  }

  if (req.method === 'POST' && urlPath === '/api/work') {
    let raw = '';
    let tooBig = false;
    req.on('data', (c) => {
      raw += c;
      if (raw.length > 1024 * 1024) { tooBig = true; req.destroy(); }
    });
    req.on('end', () => {
      if (tooBig) { res.writeHead(413); return res.end('{"ok":false,"error":"too big"}'); }
      let payload;
      try { payload = JSON.parse(raw || '{}'); }
      catch (e) { res.writeHead(400); return res.end('{"ok":false,"error":"bad json"}'); }
      handleSave(payload, (err, out) => {
        if (err) { res.writeHead(500); return res.end(JSON.stringify({ ok: false, error: String(err.message) })); }
        res.writeHead(out.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify(out));
      });
    });
    return;
  }

  if (req.method === 'POST' && urlPath === '/api/work/new') {
    let raw = '';
    let tooBig = false;
    req.on('data', (c) => {
      raw += c;
      if (raw.length > 1024 * 1024) { tooBig = true; req.destroy(); }
    });
    req.on('end', () => {
      if (tooBig) { res.writeHead(413); return res.end('{"ok":false,"error":"too big"}'); }
      let payload;
      try { payload = JSON.parse(raw || '{}'); }
      catch (e) { res.writeHead(400); return res.end('{"ok":false,"error":"bad json"}'); }
      handleCreate(payload, (err, out) => {
        if (err) { res.writeHead(500); return res.end(JSON.stringify({ ok: false, error: String(err.message) })); }
        res.writeHead(out.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify(out));
      });
    });
    return;
  }

  if (req.method === 'POST' && urlPath === '/api/feedback') {
    readBody(req, (err, payload) => {
      if (err) return json(res, 400, { ok: false, error: String(err.message) });
      const text = String(payload.text || '').trim();
      if (!text) return json(res, 400, { ok: false, error: 'empty' });
      if (text.length > 1000) return json(res, 400, { ok: false, error: 'too long' });
      const type = FB_TYPES[payload.type] ? payload.type : 'other';
      const list = readFeedback();
      const item = {
        id: 'fb_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        at: new Date().toISOString(),
        type,
        typeLabel: FB_TYPES[type],
        text,
        contact: String(payload.contact || '').slice(0, 80),
        page: String(payload.page || '').slice(0, 120),
        ua: String(payload.ua || '').slice(0, 240),
        status: 'new'
      };
      list.push(item);
      try { writeFeedback(list); }
      catch (e) { return json(res, 500, { ok: false, error: String(e.message) }); }
      return json(res, 200, { ok: true, id: item.id });
    });
    return;
  }

  if (req.method === 'GET' && urlPath === '/api/feedback') {
    const list = readFeedback();
    return json(res, 200, { ok: true, items: list.slice().reverse() });
  }

  if (req.method === 'POST' && urlPath === '/api/feedback/status') {
    readBody(req, (err, payload) => {
      if (err) return json(res, 400, { ok: false, error: String(err.message) });
      const list = readFeedback();
      const hit = list.filter((x) => x.id === payload.id)[0];
      if (!hit) return json(res, 404, { ok: false, error: 'not found' });
      hit.status = payload.status === 'done' ? 'done' : 'new';
      try { writeFeedback(list); }
      catch (e) { return json(res, 500, { ok: false, error: String(e.message) }); }
      return json(res, 200, { ok: true });
    });
    return;
  }

  if (urlPath === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end('{"ok":true,"api":"works"}');
  }

  serveStatic(urlPath, res);
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.log('PORT_BUSY ' + PORT);
    process.exit(2);
  }
  console.error(e);
  process.exit(1);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('SERVING http://127.0.0.1:' + PORT + '/');
});
