// Native horizontal scrolling for chapter and project pages.
(() => {
  const root = document.documentElement;
  const rail = document.querySelector('.sub-main');
  const contact = root.classList.contains('contact-page');
  const hero = rail.querySelector('.cat-hero');
  const cards = [...rail.querySelectorAll('.cat-work')];
  const project = root.classList.contains('project-page');
  if (!project && !cards.length) return;
  const desktop = matchMedia('(min-width:1001px), (min-width:701px) and (pointer:fine)');
  const motion = matchMedia('(prefers-reduced-motion:reduce)');
  const controls = document.createElement('div');
  controls.className = 'chapter-controls';
  controls.innerHTML = '<span>横向浏览</span>';
  const buttons = [-1,1].map(direction => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label',direction < 0 ? '向左浏览' : '向右浏览');
    button.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 12h18m-7-7 7 7-7 7"/></svg>';
    if (direction < 0) button.firstChild.style.transform = 'rotate(180deg)';
    button.onclick = () => step(direction);
    controls.append(button);
    return button;
  });
  const breadcrumb = document.querySelector('.breadcrumb');
  const home = breadcrumb.querySelector('a');
  const current = breadcrumb.querySelector('.current');
  const homeLabel = home.textContent;
  const menu = document.createElement('details');
  menu.innerHTML = '<summary aria-label="切换篇章，当前为'+current.textContent+'">'+current.textContent+
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg></summary><div class="chapter-links"></div>';
  for (const [slug,label] of [["urban","建筑｜室内"],["retail","商业｜展示"],["research","研究｜工作坊"]]) {
    const link = document.createElement('a');
    link.href = '../category/'+slug+'.html';
    link.textContent = label;
    if (label===current.textContent) link.setAttribute('aria-current','page');
    menu.lastElementChild.append(link);
  }
  function closeMenu() { menu.open = false; }
  document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target)) closeMenu();});
  document.addEventListener('focusin',e=>{if(!menu.contains(e.target)) closeMenu();});
  document.addEventListener('keydown',e=>{
    if (menu.open && e.key==='Escape') {
      closeMenu();
      menu.firstElementChild.focus({preventScroll:true});
    }
  });
  menu.lastElementChild.addEventListener('click',closeMenu);
  rail.addEventListener('scroll',closeMenu,{passive:true});
  function stylePath(enabled) {
    closeMenu();
    home.classList.toggle('chapter-home',enabled);
    if (project) {
      root.classList.toggle('chapter-grid',enabled);
      const gallery = rail.querySelector('.project-gallery');
      if (gallery) {
        if (enabled) rail.querySelector('.project-info').before(gallery);
        else rail.querySelector('.project-features').before(gallery);
      }
      breadcrumb.querySelectorAll('a')[1].classList.toggle('chapter-home',enabled);
    }
    if (enabled) {
      home.innerHTML='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M3 10 12 3l9 7v11h-6v-7H9v7H3Z"/></svg>'+homeLabel;
      if (!project) current.replaceWith(menu);
    } else {
      home.textContent=homeLabel;
      if (!project) menu.replaceWith(current);
    }
  }
  rail.before(controls);
  let active = false;
  function refresh() {
    const next = root.hasAttribute('data-ipad') || desktop.matches;
    const changed = active !== next;
    if (changed) {
      active = next;
      stylePath(active);
      root.classList.toggle('horizontal',active);
      if (active) {
        rail.tabIndex = 0;
        rail.setAttribute('aria-label',contact ? '联系横向浏览，使用左右方向键切换' : '作品横向浏览，使用左右方向键切换');
      } else {
        rail.removeAttribute('tabindex');
        rail.removeAttribute('aria-label');
      }
    }
    controls.hidden = !active || rail.scrollWidth <= rail.clientWidth + 1;
    if (changed) window.dispatchEvent(new Event('chapter:layout'));
    buttons[0].disabled = rail.scrollLeft < 1;
    buttons[1].disabled = rail.scrollLeft >= rail.scrollWidth - rail.clientWidth - 1;
  }
  function step(direction) {
    const panels = root.classList.contains('archive-page')
      ? [hero,...rail.querySelectorAll('.arc-summary > *, .arc-stage-head, .arc-item')]
      : contact ? [...rail.querySelectorAll(".contact-column")] : project
      ? [...rail.querySelectorAll('.project-head,.sg-story > .cat-work,.project-hero,.project-desc,.project-gallery figure:nth-child(odd),.project-info,.project-nav')]
      : [hero,...cards.filter((_,i)=>i%2===0)];
    const start = panels[0].getBoundingClientRect().left;
    const stops = panels.map(el=>el.getBoundingClientRect().left-start);
    // Keep the far edge of wide panels reachable on narrow screens.
    if (project) {
      const stride = rail.clientWidth * .85;
      stops.push(rail.scrollWidth - rail.clientWidth,rail.scrollLeft + stride,Math.max(0,rail.scrollLeft-stride));
      stops.sort((a,b)=>a-b);
    }
    const left = direction > 0 ? stops.find(x=>x>rail.scrollLeft+2) ?? rail.scrollWidth :
      stops.reverse().find(x=>x<rail.scrollLeft-2) ?? 0;
    rail.scrollTo({left,behavior:motion.matches?'auto':'smooth'});
  }
  rail.addEventListener('keydown',e=>{
    if (!active || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
      e.preventDefault();
      step(e.key==='ArrowRight'?1:-1);
    }
  });
  // Keep native horizontal gestures, browser zoom, and independent popup scrolling.
  document.addEventListener('wheel',e=>{
    if (!active || !e.cancelable || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey ||
        Math.abs(e.deltaX)>=Math.abs(e.deltaY) || !e.target.closest('.sub-main,.chapter-controls,.breadcrumb')) return;
    if (rail.scrollHeight > rail.clientHeight+1 &&
        (e.deltaY<0 ? rail.scrollTop>1 : rail.scrollTop+rail.clientHeight<rail.scrollHeight-1)) return;
    if (rail.scrollWidth<=rail.clientWidth) return;
    e.preventDefault();
    const unit = e.deltaMode===1 ? 24 : e.deltaMode===2 ? rail.clientWidth : 1;
    rail.scrollLeft += e.deltaY*unit;
  },{passive:false});
  rail.addEventListener('scroll',refresh,{passive:true});
  desktop.addEventListener('change',refresh);
  // Return to the same part of the chapter after reading a project.
  window.addEventListener('pagehide',()=>{
    if (active) history.replaceState({...history.state,chapterX:rail.scrollLeft},'');
  });
  window.addEventListener('pageshow',e=>{
    if (!e.persisted && active && Number.isFinite(history.state?.chapterX)) {
      rail.scrollLeft = history.state.chapterX;
    }
    refresh();
  });
  refresh();
  new ResizeObserver(refresh).observe(rail);
})();
