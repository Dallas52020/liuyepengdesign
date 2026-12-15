import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Glass, SearchField, Button } from 'glisse';

const PANEL_W = 288;
const PILL_W = 72;

function readNav(sb) {
  if (!sb) return null;
  const txt = (el) => (el && el.textContent ? el.textContent.trim() : '');
  const brandNode = sb.querySelector('.sb-brand');
  const groups = Array.from(sb.querySelectorAll('.sb-group')).map((g) => ({
    title: txt(g.querySelector('.sb-group-title')),
    aria: g.getAttribute('aria-label') || '',
    items: Array.from(g.querySelectorAll('.sb-list > li')).map((li) => {
      const a = li.querySelector('.sb-link') || li.querySelector('a');
      const itemBox = li.querySelector('.sb-item') || li;
      const key = li.getAttribute('data-cat') || li.getAttribute('data-nav') ||
        itemBox.getAttribute('data-cat') || itemBox.getAttribute('data-nav') || txt(li.querySelector('.sb-link-lb'));
      return {
        key,
        cat: li.getAttribute('data-cat') || itemBox.getAttribute('data-cat') || '',
        label: txt(li.querySelector('.sb-link-lb')) || txt(a),
        count: txt(li.querySelector('.sb-count')),
        href: a ? a.getAttribute('href') : '#',
        title: a ? a.getAttribute('title') || '' : '',
        icon: (li.querySelector('.sb-ico') || {}).innerHTML || '',
        active: itemBox.classList.contains('is-active') || li.classList.contains('is-active'),
      };
    }),
  })).filter((g) => g.items.length);

  const foot = {
    title: txt(sb.querySelector('.sb-foot > .sb-group-title')),
    lines: Array.from(sb.querySelectorAll('.sb-contact li')).map((li) => {
      const a = li.querySelector('a');
      return { href: a ? a.getAttribute('href') : '', text: txt(li) };
    }),
  };
  const contactEl = sb.querySelector('.sb-contact');
  return {
    brandHTML: brandNode ? brandNode.innerHTML : '',
    brandHref: brandNode ? brandNode.getAttribute('href') : 'index.html',
    version: txt(sb.querySelector('.brand-ver-num')),
    verTag: txt(sb.querySelector('.brand-ver-tag')),
    groups,
    foot,
    base: document.body.getAttribute('data-base') || '',
    works: window.SITE_WORKS || [],
    cats: window.SITE_CAT || {},
    showFoot: !!contactEl,
  };
}

export default function App({ data, dark }) {
  const ipad = document.documentElement.hasAttribute("data-ipad");
  // 拖动用视口坐标测量，指示块在放大后的面板内绘制。
  const panelScale = ipad ? 2 : 1;
  const [collapsed, setCollapsed] = useState(() => {
    try {
      const s = localStorage.getItem('lpf.sb.collapsed');
      if (s === '1') return true;
      if (s === '0') return false;
    } catch (e) { /* ignore */ }
    return ipad || window.innerWidth <= 1000;
  });
  const [hoverKey, setHoverKey] = useState(null);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  // 收回时先让输入区留着一起收窄、淡出，收完再切回圆钮，否则圆钮一跳出来就像瞬间缩回
  const [searchClosing, setSearchClosing] = useState(false);
  const closeTimer = useRef(0);
  const searchBoxRef = useRef(null);
  const [fly, setFly] = useState(null);
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const rowRefs = useRef({});
  const flyOpenTimer = useRef(0);
  const flyCloseTimer = useRef(0);
  const [drag, setDrag] = useState(null); // { top, height, sx, sy, active }
  const dragRef = useRef(null);
  const suppressRef = useRef(false);

  const expanded = !collapsed;
  // 宽度跟 collapse 同步翻，过渡交给 CSS，避免点击后先卡一个双 rAF 的空档
  const previous = useRef(collapsed);
  const [topPx, setTopPx] = useState(null);
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const snap = () => {
      const h = el.offsetHeight || 0;
      const next = Math.max(ipad ? 160 : window.innerWidth > 1000 ? 88 : 24,
        Math.round((window.innerHeight - h) / 48) * 24);
      setTopPx(next);
    };
    snap();
    const ro = new ResizeObserver(snap);
    ro.observe(el);
    window.addEventListener("resize", snap);
    return () => { ro.disconnect(); window.removeEventListener("resize", snap); };
  }, [expanded, searchOpen, ipad]);

  const width = collapsed ? PILL_W : PANEL_W;
  // animatingState：展开/收起过渡期间临时关掉重材质（镜边纹理每帧重算会卡顿）
  const [animating, setAnimating] = useState(false); // animatingState
  useLayoutEffect(() => {
    if (previous.current === collapsed) return;
    previous.current = collapsed;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setAnimating(false);
      return;
    }
    setAnimating(true);
    const t = setTimeout(() => setAnimating(false), 350);
    return () => clearTimeout(t);
  }, [collapsed]);

  // 收回：保留输入区，让 CSS 过渡把宽度从展开值收到 48px，收完再卸载内容
  const closeSearch = useCallback(() => {
    if (searchClosing) return;
    // 立刻关：宽度马上开始过渡，内容靠 searchClosing 再留 470ms，避免「点完没反应」
    setSearchOpen(false);
    setSearchClosing(true);
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setSearchClosing(false), 470);
  }, [searchClosing]);

  // 搜索框独立开合：不跟导航栏一起展开，只有点它才展开
  useEffect(() => {
    if (!searchOpen) return;
    const onDown = (e) => {
      const box = document.querySelector('.lpf-searchbox');
      if (box && !box.contains(e.target)) closeSearch();
    };
    const onKey = (e) => { if (e.key === 'Escape') closeSearch(); };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [searchOpen, closeSearch]);

  const flat = useMemo(() => data.groups.flatMap((g) => g.items), [data]);
  const activeKey = useMemo(() => {
    const hit = flat.find((it) => it.active);
    return hit ? hit.key : '';
  }, [flat]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return data.works
      .filter((w) => {
        const cat = data.cats[w.cat] || {};
        return (w.title || '').toLowerCase().includes(q) ||
          (w.loc || '').toLowerCase().includes(q) ||
          (cat.label || '').toLowerCase().includes(q) ||
          (cat.title || '').toLowerCase().includes(q);
      })
      .slice(0, 7);
  }, [query, data]);

  useEffect(() => {
    document.documentElement.classList.toggle('sb-collapsed', collapsed);
    try { localStorage.setItem('lpf.sb.collapsed', collapsed ? '1' : '0'); } catch (e) {}
  }, [collapsed]);

  const snapTimer = useRef(0);
  function cancelTrack() {
    clearTimeout(snapTimer.current);
    if (dragRef.current) suppressRef.current = true;
    dragRef.current = null;
    setDrag(null);
  }
  function dismissFly() {
    clearTimeout(flyOpenTimer.current);
    clearTimeout(flyCloseTimer.current);
    setFly(null);
  }
  useEffect(() => {
    function onKey(e) {
      if (e.key !== 'Escape') return;
      dismissFly();
      cancelTrack();
      setQuery('');
    }
    function onScroll() { dismissFly(); cancelTrack(); }
    window.addEventListener('blur', onScroll);
    window.addEventListener('resize', onScroll);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      clearTimeout(snapTimer.current);
      clearTimeout(flyOpenTimer.current);
      clearTimeout(flyCloseTimer.current);
      window.removeEventListener('blur', onScroll);
      window.removeEventListener('resize', onScroll);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const onRootEnter = () => {
    clearTimeout(flyCloseTimer.current);
  };
  const onRootLeave = () => {
    setHoverKey(null);
    scheduleFlyClose();
  };

  function scheduleFlyClose() {
    clearTimeout(flyOpenTimer.current);
    clearTimeout(flyCloseTimer.current);
    flyCloseTimer.current = setTimeout(() => setFly(null), 200);
  }

  // ── 收起态：整条导航当作竖向滑轨，按住选中块拖动、松手吸附到最近一项 ──
  function trackRows() {
    const nav = listRef.current;
    if (!nav) return null;
    const navRect = nav.getBoundingClientRect();
    const rows = Object.keys(rowRefs.current).map((key) => {
      const b = rowRefs.current[key].getBoundingClientRect();
      return { key, center: b.top - navRect.top + b.height / 2 };
    }).sort((a, b) => a.center - b.center);
    return { nav, height: navRect.height, rows };
  }

  function onTrackDown(e) {
    if (!e.isPrimary || e.button !== 0) return;
    cancelTrack();
    suppressRef.current = false;
    const row = e.target.closest('.lpf-row');
    if (!collapsed || !row || e.pointerType === 'touch') return;
    const box = row.getBoundingClientRect();
    row.setPointerCapture(e.pointerId);
    e.preventDefault(); // 阻止链接被打成原生拖拽，pointermove 才不会被吞掉
    const t = trackRows();
    if (!t) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      baseTop: box.top - t.nav.getBoundingClientRect().top,
      height: box.height,
      moved: false,
      lastY: e.clientY,
      lastT: performance.now(),
      rows: t.rows,
      maxTop: t.rows[t.rows.length - 1].center - box.height / 2,
    };
  }

  function onTrackMove(e) {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const raw = e.clientY - d.startY;
    if (!d.moved && Math.abs(raw) < 6) return;
    if (!d.moved) {
      d.moved = true;
      dismissFly();
      setHoverKey(null);
    }
    const now = performance.now();
    const v = (e.clientY - d.lastY) / Math.max(8, now - d.lastT); // px/ms
    d.lastY = e.clientY;
    d.lastT = now;
    // 拖起来先给一点基础拉伸，再按拖速叠加，速度越快拉得越长
    const stretch = Math.min(0.3, 0.06 + Math.abs(v) * 0.5);
    const top = Math.max(d.rows[0].center - d.height / 2, Math.min(d.baseTop + raw, d.maxTop));
    d.top = top;
    setDrag({
      top,
      height: d.height,
      sy: 1 + stretch,
      sx: 1 - stretch * 0.5,
      active: true,
    });
  }

  function onTrackUp(e) {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const bounds = listRef.current.parentElement.getBoundingClientRect();
    if (e.clientX < bounds.left || e.clientX > bounds.right ||
        e.clientY < bounds.top || e.clientY > bounds.bottom) return cancelTrack();
    onTrackMove(e);
    dragRef.current = null;
    if (!d.moved) return;
    // 吸附到最近一项
    const mid = d.top + d.height / 2;
    let best = d.rows[0];
    for (const r of d.rows) if (Math.abs(r.center - mid) < Math.abs(best.center - mid)) best = r;
    const snapTop = Math.max(2, Math.min(best.center - d.height / 2, d.maxTop));
    suppressRef.current = true;
    setDrag({ top: snapTop, height: d.height, sy: 1, sx: 1, active: false });
    snapTimer.current = setTimeout(() => {
      suppressRef.current = false; // 松手后的那次原生 click 已被吞掉，这里放行目标项
      try {
        const node = rowRefs.current[best.key];
        if (node) node.click();
      } catch (err) {}
      setDrag(null);
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 160);
  }

  function onRowEnter(item, node) {
    clearTimeout(flyCloseTimer.current);
    setHoverKey(item.key);
    clearTimeout(flyOpenTimer.current);
    if (item.cat && !collapsed) {
      flyOpenTimer.current = setTimeout(() => {
        const root = rootRef.current;
        if (!root || !node) return;
        const rr = root.getBoundingClientRect();
        const nr = node.getBoundingClientRect();
        const c = data.cats[item.cat] || {};
        setFly({
          key: item.key,
          cat: item.cat,
          left: Math.round(rr.right + 10),
          top: Math.max(16, Math.min(Math.round(nr.top - 20), window.innerHeight - 320)),
          no: c.no || '',
          title: c.title || item.label,
          slug: c.slug || '',
          items: data.works.filter((w) => w.cat === item.cat).slice(0, 5),
        });
      }, 90);
    } else {
      setFly(null);
    }
  }

  const collapseBtn = (
    <Button
      className="lpf-collapse"
      aria-label={collapsed ? '展开导航栏' : '收起导航栏'}
      title={collapsed ? '展开导航栏' : '收起导航栏'}
      onClick={() => { cancelTrack(); dismissFly(); setCollapsed((v) => !v); }}
      icon={(
        <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <path d={collapsed ? 'M7 4.4 11.2 9 7 13.6' : 'M11 4.4 6.8 9l4.2 4.6'} />
        </svg>
      )}
    />
  );

  const openSettings = () => {
    setFly(null);
    if (typeof window.__lpfLoadSettingsGlass === 'function') window.__lpfLoadSettingsGlass();
    const legacy = document.querySelector('.sb-item[data-nav="settings"] .sb-link');
    if (legacy) legacy.click();
    else {
      const panel = document.getElementById('settingsPanel');
      if (panel) panel.classList.add('is-open');
    }
  };

  const settingsItem = data.groups.reduce((acc, g) => acc || g.items.find((it) => it.key === 'settings'), null);
  const groups = data.groups
    .map((g) => ({ ...g, items: g.items.filter((it) => it.key !== 'settings') }))
    .filter((g) => g.items.length);
  const settingsBtn = (
    <div className="lpf-setfab" data-theme={dark ? 'dark' : 'light'}>
      <Button
        className="lpf-setbtn"
        variant="glass"
        aria-label="设置"
        title="设置"
        onClick={openSettings}
        icon={settingsItem
          ? <span dangerouslySetInnerHTML={{ __html: settingsItem.icon }} />
          : (
            <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
              <circle cx="9" cy="9" r="2.4" />
              <path d="M9 2.6v1.6M9 13.8v1.6M2.6 9h1.6M13.8 9h1.6M4.5 4.5l1.1 1.1M12.4 12.4l1.1 1.1M13.5 4.5l-1.1 1.1M5.6 12.4l-1.1 1.1" />
            </svg>
          )}
      />
    </div>
  );

  return (
    <>
    <div
      className={animating ? 'lpf-root is-animating' : 'lpf-root'}
      data-expanded={expanded ? 'true' : 'false'}
      data-theme={dark ? 'dark' : 'light'}
      ref={rootRef}
      style={topPx == null ? undefined : { top: topPx + 'px', transform: 'none' }}
      onPointerEnter={onRootEnter}
      onPointerLeave={onRootLeave}
    >
      <div ref={searchBoxRef} className="lpf-searchbox" data-open={(searchOpen || searchClosing) ? 'true' : 'false'} data-closing={searchClosing ? 'true' : 'false'} style={{ width: searchOpen ? PANEL_W - 12 : 48 }}>
        {(searchOpen || searchClosing) ? (
        <div className="lpf-searchfield">
          <div className="lpf-search" style={{ position: 'relative' }}>
            <SearchField
              aria-label="搜索作品"
              placeholder="搜索作品"
              value={query}
              onValueChange={setQuery}
              size="lg"
            />
            {query.trim() ? (
              <Glass className="lpf-results" style={{ borderRadius: 16 }}>
                {results.length ? results.map((w) => (
                  <a className="lpf-result" key={w.slug} href={`${data.base}project/${w.slug}.html`}>
                    <span className="t">{w.title}</span>
                    <span className="c">{(data.cats[w.cat] || {}).label || ''}</span>
                  </a>
                )) : <p className="lpf-empty">没有匹配的作品</p>}
              </Glass>
            ) : null}
          </div>
        </div>
        ) : (
          <Button
            className="lpf-searchbtn"
            variant="glass"
            aria-label="搜索作品"
            title="搜索作品"
            onClick={() => {
              clearTimeout(closeTimer.current);
              setSearchClosing(false);
              setSearchOpen(true);
              setTimeout(() => {
                const el = document.querySelector('.lpf-searchbox input');
                if (el) el.focus();
              }, 120);
            }}
            icon={(
              <svg viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <circle cx="7.8" cy="7.8" r="5.2" stroke="currentColor" strokeWidth="1.4" />
                <path d="M11.8 11.8l3.6 3.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            )}
          />
        )}
      </div>

      <Glass
        className="lpf-panel"
        style={{ width, borderRadius: PILL_W / 2, '--lg-blur': '44px' }}
      >
        <div className="lpf-head">
          {expanded ? (
            <a className="lpf-brand" href={data.brandHref} aria-label="刘业鹏个人作品集 首页">
              <span dangerouslySetInnerHTML={{ __html: data.brandHTML }} />
            </a>
          ) : null}
          {collapseBtn}
        </div>

        <div className="lpf-scroll" onScroll={() => { dismissFly(); cancelTrack(); }}>
          <nav
            aria-label="主导航"
            ref={listRef}
            style={{ position: 'relative' }}
            onPointerDown={onTrackDown}
            onPointerMove={onTrackMove}
            onPointerUp={onTrackUp}
            onPointerCancel={cancelTrack}
            onLostPointerCapture={() => { if (dragRef.current) cancelTrack(); }}
          >
            {drag ? (
              <div
                className={'lpf-pill lpf-pill--cursor is-on' + (drag.active ? ' is-drag' : '')}
                style={{ transform: `translate3d(0,${drag.top / panelScale}px,0) scale(${drag.sx}, ${drag.sy})`, height: drag.height / panelScale }}
                aria-hidden="true"
              />
            ) : null}
            {groups.map((g) => (
              <div className="lpf-group" key={g.title || g.aria}>
                {g.title ? <p className="lpf-group-title">{g.title}</p> : null}
                <ul className="lpf-list" role="list">
                  {g.items.map((it) => {
                    const isActive = it.key === activeKey;
                    const handleEnter = (e) => {
                      onRowEnter(it, e.currentTarget);
                    };
                    const handleClick = (e) => {
                      if (suppressRef.current && e.detail) {
                        e.preventDefault();
                        suppressRef.current = false;
                      }
                    };
                    return (
                      <li key={it.key} role="none">
                        <a
                          className={'lpf-row' + (isActive ? ' is-active' : '')}
                          aria-current={isActive ? 'page' : undefined}
                          href={it.href}
                          draggable={false}
                          title={it.title || undefined}
                          ref={(node) => { if (node) rowRefs.current[it.key] = node; else delete rowRefs.current[it.key]; }}
                          onPointerEnter={handleEnter}
                          onFocus={handleEnter}
                          onClick={handleClick}
                        >
                          {isActive && !drag ? (
                            <span className="lpf-pill lpf-pill--cursor is-on" aria-hidden="true" />
                          ) : null}
                          {hoverKey === it.key && it.key !== activeKey ? (
                            <span className="lpf-pill lpf-pill--hover is-on" aria-hidden="true" />
                          ) : null}
                          <span className="lpf-ico" aria-hidden="true" dangerouslySetInnerHTML={{ __html: it.icon }} />
                          {it.label ? <span className="lpf-label">{it.label}</span> : null}
                          {it.count && expanded ? <span className="lpf-count">{it.count}</span> : null}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          {/* 展开态底部的联系信息已移除 */}
        </div>
      </Glass>

      {fly && expanded ? (
        <Glass
          className="lpf-fly"
          style={{ left: fly.left, top: fly.top, borderRadius: 22, '--lg-blur': '40px' }}
          onPointerEnter={() => clearTimeout(flyCloseTimer.current)}
          onPointerLeave={scheduleFlyClose}
        >
          <div className="lpf-fly-head">
            {fly.no ? <span className="lpf-fly-no">{fly.no}</span> : null}
            <span className="lpf-fly-title">{fly.title}</span>
            <a className="lpf-fly-all" href={`${data.base}category/${fly.slug}.html`}>全部 →</a>
          </div>
          {fly.items.length ? fly.items.map((w) => (
            <a className="lpf-fly-item" key={w.slug} href={`${data.base}project/${w.slug}.html`}>
              <span className="t">{w.title}</span>
              {w.loc ? <span className="m">{w.loc}</span> : null}
            </a>
          )) : <p className="lpf-empty">暂无项目</p>}
        </Glass>
      ) : null}
    </div>
    {settingsBtn}
    </>
  );
}

export { readNav };
