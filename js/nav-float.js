/* iPad 从历史记录恢复时也检查设置样式。新样式加载成功后再替换旧表。 */
(function () {
    var root = document.documentElement;
    if (!root.hasAttribute('data-ipad') && navigator.maxTouchPoints > 1 &&
        /Macintosh|iPad/.test(navigator.userAgent)) {
        root.setAttribute('data-ipad', '');
    }
    if (!root.hasAttribute('data-ipad')) return;
    var revision = 335;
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
        if (!event.persisted) return;
        checkStyles();
        // A restored page may predate a deployment. Never discard a form or scroll state.
        if (!root.dataset.build || location.protocol === 'file:' || document.getElementById('buildRefresh')) return;
        const url = new URL(location.href);
        url.searchParams.set('_check',Date.now());
        fetch(url,{cache:'no-store'}).then(r=>r.ok?r.text():'').then(text=>{
            const next=/<html[^>]* data-build="([0-9a-f]{10})"/i.exec(text)?.[1];
            if (!next || next===root.dataset.build || document.getElementById('buildRefresh')) return;
            const link=document.createElement('a');
            link.id='buildRefresh';
            link.textContent='发现新版本 · 刷新更新';
            const target=new URL(location.href);
            target.searchParams.set('v',next);
            link.href=target.href;
            link.style.cssText='position:fixed;z-index:1100;bottom:calc(18px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);padding:14px 20px;border-radius:40px;background:var(--ink,#111);color:var(--paper,#fff);white-space:nowrap';
            if(root.classList.contains('m-bottom-nav')) link.style.bottom='calc(164px + env(safe-area-inset-bottom))';
            document.body.append(link);
        }).catch(()=>{});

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

/* 桌面和 iPad 开发工具：轮盘按钮即试片。仅在本机预览，不改写访客的玻璃设置。 */
(function initGlassSample() {
    const html = document.documentElement;
    const wheel = document.getElementById('devWheel');
    const knob = document.getElementById('devWheelToggle');
    const desktop = !html.hasAttribute('data-ipad');
    if (!wheel || !knob) return;
    if (desktop && !matchMedia('(any-pointer:fine), (hover:hover)').matches && navigator.maxTouchPoints>0) return;
    if (desktop) html.setAttribute('data-desktop-lab','');

    const optics = {bend:2,split:0.6,band:25,curve:60,drop:8,soft:24,ink:100,size:100,angle:152};
    // Bottom to top. Each group owns its controls and reset values.
    const layers = [
        ['阴影层','控制玻璃在背景上的投影',[
            ['shade','投影浓度',100,'%'],['drop','向下偏移',32,'px'],['soft','柔化半径',60,'px']]],
        ['玻璃层','调整透光、背景和边缘折射',[
            ['alpha','不透明度',100,'%'],['blur','背景模糊',32,'px'],['sat','背景饱和度',200,'%'],
            ['bend','折射强度',5,'',0.1],['split','边缘色散',5,'',0.1],
            ['band','边缘宽度 · 半径占比',40,'%'],['curve','边缘曲率',100,'%']]],
        ['内容层','调整试片和同步按钮的前景图标',[
            ['ink','图标不透明度',100,'%',1,20],['size','图标大小',150,'%',1,60]]],
        ['强光层','调整玻璃表面的亮边和反光',[
            ['shine','强光强度',100,'%'],['rim','亮边厚度',8,'px',0.5],['angle','光照角度',360,'°']]]
    ];
    // Large surfaces use diffusion and readable foregrounds, never the button lens.
    const surfaces = [
        ['阴影层','浮窗与页面之间的投影',layers[0][2]],
        ['玻璃层','调节大面积磨砂玻璃的透光和背景色彩',[
            ...layers[1][2].slice(0,3),['light','背景亮度',150,'%',1,50]]],
        ['内容层','为浮窗文字增加柔和衬底，不改变按钮图标',[
            ['halo','文字衬底浓度',100,'%'],['radius','衬底半径',12,'px']]],
        ['强光层','控制沿窗框分布的高光',layers[3][2]]
    ];
    const groups = [layers,surfaces];
    const fieldSets = groups.map(group=>group.flatMap(layer=>layer[2]));
    const initial = [
        {...optics,alpha:10,blur:0,sat:100,rim:1,shine:65,shade:30},
        {alpha:62,blur:22,sat:125,light:100,halo:45,radius:4,rim:1,shine:55,angle:145,shade:18,drop:12,soft:36}
    ];
    const glyph = document.createElement('span');
    glyph.className = 'sample-glyph';
    glyph.setAttribute('aria-hidden','true');
    knob.append(glyph);
    const keys = ['lpf.dev.glass.v1','lpf.dev.surface.v1'];
    function read(index) {
        const validate = value => {
            if(!value) return null;
            const v = index ? value : {...optics,...value};
            return fieldSets[index].every(([id,,max,,,min=0]) =>
                Number.isFinite(v[id]) && v[id]>=min && v[id]<=max) ? v : null;
        };
        let saved;
        try { saved=JSON.parse(localStorage.getItem(keys[index])); } catch {}
        return {draft:validate(saved?.draft),applied:validate(saved?.applied),
            slots:[0,1,2].map(i=>validate(saved?.slots?.[i]))};
    }
    const banks=keys.map((_,i)=>read(i));
    let mode=0;
    const defaults=()=>({...initial[mode]});
    let {draft,applied,slots}=banks[0];
    function remember() { banks[mode]={draft,applied,slots}; }
    let editing = false, comparing = false, timer, start, held = false;
    const persist = () => {
        try { remember(); localStorage.setItem(keys[mode],JSON.stringify(banks[mode])); return true; }
        catch { return false; }
    };
    const enter = document.createElement('button');
    enter.type = 'button';
    enter.className = 'sample-entry';
    enter.textContent = '玻璃';
    enter.setAttribute('aria-label','按钮试片与浮窗材质');
    wheel.append(enter);
    knob.title = desktop ? '点击展开工具，长按鼠标左键调试玻璃' : '轻点展开工具，长按调试玻璃';
    if (desktop) {
        // 编辑时圆片扩大一倍，保留原轮盘的拖动坐标和存储位置。
        const ring = document.getElementById('devWheelRing');
        function fitDesktopWheel() {
            if (wheel.hidden) return;
            const r = wheel.getBoundingClientRect();
            const x = r.left + 24, y = r.top + 24;
            const direction = x < innerWidth/2 ? 1 : -1;
            const clamp = (n,min,max)=>Math.max(min,Math.min(n,max));
            knob.style.setProperty('--sample-x',clamp(x,52,innerWidth-52)-x+'px');
            knob.style.setProperty('--sample-y',clamp(y,52,innerHeight-52)-y+'px');
            enter.style.left = (clamp(x,38,innerWidth-38)-x-10)+'px';
            enter.style.top = y<90?'58px':'-48px';
            ring.style.setProperty('--tools-x',direction*110+'px');
            ring.style.setProperty('--tools-y',clamp(y,86,innerHeight-86)-y+'px');
            ring.style.setProperty('--tools-curve',-direction*20+'px');
        }
        fitDesktopWheel();
        new MutationObserver(fitDesktopWheel).observe(wheel,{attributes:true,attributeFilter:['hidden','style']});
        window.addEventListener('resize',fitDesktopWheel);
        function collapseMenu() {
            if (wheel.classList.contains('is-open')) knob.click();
        }
        document.addEventListener('pointerdown',e=>{if(!wheel.contains(e.target)) collapseMenu();});
        document.addEventListener('keydown',e=>{
            if(e.key==='Escape' && wheel.classList.contains('is-open')) {collapseMenu();knob.focus();}
        });
    }
    const panel = document.createElement('aside');
    panel.id = 'glassLab';
    panel.hidden = true;
    panel.setAttribute('aria-label','按钮试片与浮窗材质');
    panel.innerHTML = '<header><strong>玻璃调试</strong><button data-act="exit" aria-label="退出试片">×</button></header>' +
        '<div class="lab-modes" role="group" aria-label="调节对象"><button data-mode="0" aria-pressed="true">按钮试片</button><button data-mode="1" aria-pressed="false">浮窗材质</button></div>'+
        '<p>拖动圆片查看背景 · 轻点圆片收放面板</p>' +
        '<section class="surface-scene" aria-hidden="true"><span>浮窗预览</span></section>'+
        '<section role="tablist" aria-label="材质图层，从底到顶">'+
        layers.map(([name],i)=>`<button role="tab" id="layerTab${i}" aria-controls="layerBody${i}" aria-selected="${i===1}" tabindex="${i===1?0:-1}"><i aria-hidden="true">0${i+1}</i>${name}</button>`).join('')+'</section>'+
        '<section class="lab-controls"></section>'+
        '<label class="lab-sync"><input type="checkbox"><span>同步独立按钮（不含导航栏）</span></label>' +
        '<div><button data-act="compare" aria-pressed="false">对比原效果</button><button data-act="layerReset">重置本层</button><button data-act="reset">全部重置</button></div>' +
        '<div><select aria-label="预设位置"></select><button data-act="save">保存</button><button data-act="load">载入</button></div>' +
        '<div><button data-act="clear">取消本机应用</button><button data-act="apply">应用到本机</button></div>' +
        '<p role="status"></p>';

    document.body.append(panel);
    const find = s=>panel.querySelector(s);
    const sync = find('[type=checkbox]');
    const picker = find('select');
    const message = text=>{find('[role=status]').textContent=text;};
    function configure() {
        panel.dataset.mode=mode;
        panel.querySelectorAll('button[data-mode]').forEach(btn=>{
            btn.setAttribute('aria-pressed',String(Number(btn.dataset.mode)===mode));
        });
        find('p').textContent=mode?'预览导航、设置、搜索和提示浮窗 · 不影响按钮':'拖动圆片查看背景 · 轻点收放面板';
        find('.lab-sync span').textContent=mode?'同步预览浮窗':'同步独立按钮（不含导航栏）';
        find('.lab-controls').innerHTML=groups[mode].map(([,hint,items],i)=>
            `<section role="tabpanel" id="layerBody${i}" aria-labelledby="layerTab${i}" ${i===1?'':'hidden'}>
            <small>${hint}</small>`+
            items.map(([id,label,max,,step=1,min=0])=>`<label class="lab-range">${label}<output></output><input aria-label="${label}" type="range" name="${id}" step="${step}" min="${min}" max="${max}"></label>`).join('')+
            (!mode && i===2?'<button type="button" class="lab-pin" aria-pressed="false">在其他层也显示图标</button>':'')+
            '</section>').join('');
        const pin=find('.lab-pin');
        if(pin) pin.onclick=()=>{
            const pinned=pin.getAttribute('aria-pressed')!=='true';
            pin.setAttribute('aria-pressed',String(pinned));
            pin.textContent=pinned?'仅在内容层显示图标':'在其他层也显示图标';
            selectLayer(layer);
        };
        sync.checked=true;
        comparing=false;
        draft ||= defaults();
        selectLayer(1);
        options();
        message('实时预览 · 未应用的调整退出后还原');
    }
    panel.querySelectorAll('button[data-mode]').forEach(btn=>btn.onclick=()=>{
        const next=Number(btn.dataset.mode);
        if(next===mode) return;
        remember();
        mode=next;
        ({draft,applied,slots}=banks[mode]);
        configure();
        paint();
    });
    let layer = 1;
    const tabs = [...panel.querySelectorAll('[role=tab]')];
    function selectLayer(index) {
        layer=index;
        tabs.forEach((tab,i)=>{
            tab.setAttribute('aria-selected',String(index===i));
            tab.tabIndex=index===i?0:-1;
            find('#layerBody'+i).hidden=index!==i;
        });
        find('.lab-controls').scrollTop=0;
        wheel.classList.toggle('preview-icon',!mode && (index===2 || find('.lab-pin')?.getAttribute('aria-pressed')==='true'));
        position();
    }
    tabs.forEach((tab,i)=>{
        tab.onclick=()=>selectLayer(i);
        tab.onkeydown=e=>{
            const next={ArrowLeft:(i+3)%4,ArrowRight:(i+1)%4,Home:0,End:3}[e.key];
            if(next===undefined) return;
            e.preventDefault();
            selectLayer(next);
            tabs[next].focus();
        };
    });
    function options() {
        const index = picker.selectedIndex;
        picker.replaceChildren(...slots.map((v,i)=>new Option('预设 '+(i+1)+(v?'':' · 空'),String(i))));
        picker.selectedIndex = Math.max(0,index);
        find('[data-act=load]').disabled = !slots[picker.selectedIndex];
    }
    // React mounts after the resize event. Observe only real controls, never the
    // inert copies or SVG nodes that Glisse creates while fitting a lens.
    const chapterTargets='.horizontal .chapter-controls button,.horizontal .breadcrumb :is(.chapter-home,summary)';
    const lensTargets=chapterTargets+',.sg-actions button,.lpf-setbtn,.m-setfab,.m-search:not(.is-open),.back-top-fab,#sbMenuBtn,.sg-head button';
    let syncFrame=0;
    function scheduleSync() {
        if(syncFrame) return;
        syncFrame=requestAnimationFrame(()=>{
            syncFrame=0;
            paint();
            if(editing && !panel.hidden) position();
        });
    }
    const changes=new MutationObserver(records=>{
        for(const record of records) {
            for(const node of [...record.addedNodes,...record.removedNodes]) {
                if(node.nodeType!==1 || node.closest('[inert]')) continue;
                if(node.matches(lensTargets) || node.querySelector(lensTargets)) return scheduleSync();
            }
        }
    });
    const themeChanges=new MutationObserver(scheduleSync);
    let observing=false;
    document.addEventListener('transitionend',e=>{
        if(e.propertyName==='width' && e.target.matches('.lpf-searchbox,.m-search')) scheduleSync();
    });
    window.addEventListener('pageshow',e=>{
        if(!e.persisted) return;
        banks.forEach((bank,i)=>bank.applied=read(i).applied);
        applied=banks[mode].applied;
        paint();
        scheduleSync();
    });
    window.addEventListener('lpf:optics-ready',scheduleSync);
    window.addEventListener('chapter:layout',scheduleSync);
    window.addEventListener('resize',()=>{if(editing || banks[0].applied) paint();});
    function material(node,v,index=0) {
        for(const [id,,,unit] of fieldSets[index]) {
            const prop = (index?'--surface-lab-':'--sample-')+id;
            if(v) node.style.setProperty(prop,unit==='%'?String(v[id]/100):v[id]+(unit==='°'?'deg':unit));
            else node.style.removeProperty(prop);
        }
    }
    function paint() {
        remember();
        const active = !wheel.hidden;
        function live(i) {
            if(!active) return i===0 ? banks[0].applied : null;
            if(editing && mode===i) {
                if(comparing) return null;
                if(sync.checked) return draft;
            }
            return banks[i].applied;
        }
        const buttons=live(0), surface=live(1);
        const shared=buttons || (html.matches('.chapter-grid.horizontal') ? initial[0] : null);
        html.toggleAttribute('data-surface-preview',!!surface);
        material(html,surface,1);
        material(find('.surface-scene span'),editing && mode && !comparing ? draft : null,1);
        if(observing!==!!shared) {
            observing=!!shared;
            if(observing) {
                changes.observe(document.body,{subtree:true,childList:true});
                const search=document.querySelector('.m-search');
                if(search) themeChanges.observe(search,{attributes:true,attributeFilter:['class']});
                themeChanges.observe(html,{attributes:true,attributeFilter:['class']});
            } else {
                changes.disconnect();
                themeChanges.disconnect();
            }
        }
        // Keep the entire navigation subtree out of both the CSS and optical previews.
        const targets = new Set(shared ? [...document.querySelectorAll(buttons ? lensTargets : chapterTargets)]
            .filter(node=>!node.closest('.lpf-root,.sidebar,.m-botnav,[inert]')) : []);
        document.querySelectorAll('[data-button-glass]').forEach(node=>{
            if(targets.has(node)) return;
            node.removeAttribute('data-button-glass');
            material(node,null);
        });
        targets.forEach(node=>{
            node.toggleAttribute('data-button-glass',true);
            material(node,shared);
        });
        wheel.toggleAttribute('data-button-preview',!!shared);
        const sample = editing && active && !mode && !comparing ? draft : null;
        wheel.toggleAttribute('data-sample',!!sample);
        material(wheel,sample || shared);
        if (window.__LPFNavGlass?.previewOptics) {
            window.__LPFNavGlass.previewOptics(knob,sample,shared);
        } else if ((sample || shared) && !document.querySelector('script[data-sample-engine]')) {
            const nav = document.querySelector('script[src*="js/nav.js"]');
            if (!nav) return;
            const script = document.createElement('script');
            script.dataset.sampleEngine = '';
            script.src = new URL('nav-glass.js'+(new URL(nav.src).search || '?v=optics1'),nav.src).href;
            script.onerror = () => { script.remove(); message('折射组件加载失败，调节参数可重试'); };
            document.body.append(script);
        }
        if(!editing) return;
        for (const [id,,,unit] of fieldSets[mode]) {
            const input = find('[name='+id+']');
            input.value = draft[id];
            input.previousElementSibling.value = draft[id]+unit;
            input.style.setProperty('--fill',100*(draft[id]-Number(input.min))/(Number(input.max)-Number(input.min))+'%');
            input.disabled = comparing;
        }
        find('[data-act=compare]').setAttribute('aria-pressed',String(comparing));
        find('[data-act=compare]').textContent = comparing?'返回预览':'对比原效果';
        find('[data-act=apply]').disabled = comparing;
        find('[data-act=clear]').disabled = !applied;
        sync.disabled = comparing;
        panel.classList.toggle('comparing',comparing);
    }
    function position() {
        const r = knob.getBoundingClientRect();
        const left = r.left + r.width/2;
        const settingsOpen=document.getElementById('settingsPanel')?.classList.contains('is-open');
        panel.classList.toggle('lab-right',settingsOpen ?
            document.getElementById('settingsPanel').getBoundingClientRect().left<innerWidth/2 :
            mode ? true : left<innerWidth/2);
        panel.classList.toggle('lab-bottom',r.top+48<innerHeight/2);
        panel.classList.toggle('lab-stack',Math.max(r.left,innerWidth-r.right)<panel.offsetWidth+28);
    }
    function showPanel(show) {
        panel.hidden = !show;
        if(show) position();
        knob.setAttribute('aria-expanded',String(show));
    }
    function open() {
        if (wheel.hidden || editing) return;
        if (wheel.classList.contains('is-open')) knob.click();
        draft ||= defaults();
        editing = true;
        comparing = false;
        sync.checked = false;
        wheel.classList.add('sampling');
        knob.setAttribute('aria-controls','glassLab');
        knob.setAttribute('aria-label','玻璃试片，轻点收放面板，长按退出');
        configure();
        paint();
        showPanel(true);
        if(desktop) find('[data-act=exit]').focus({preventScroll:true});
    }
    function close() {
        if(!editing) return;
        editing = comparing = false;
        wheel.classList.remove('sampling');
        knob.setAttribute('aria-label','开发工具轮盘');
        knob.setAttribute('aria-controls','devWheelRing');
        showPanel(false);
        paint();
        knob.focus({preventScroll:true});
    }
    panel.addEventListener('input',e=>{
        if(e.target.type!=='range') return;
        draft[e.target.name] = e.target.valueAsNumber;
        message(sync.checked?'正在同步预览 · 退出后还原':(mode?'仅调试浮窗样块':'仅调试圆片'));
        paint();
    });
    sync.onchange = ()=>{paint();message(sync.checked?'正在同步预览 · 退出后还原':(mode?'仅调试浮窗样块':'仅调试圆片'));};
    picker.onchange = ()=>{find('[data-act=load]').disabled=!slots[picker.selectedIndex];};
    panel.addEventListener('click',e=>{
        const action=e.target.closest('button')?.dataset.act;
        if(!action) return;
        const i=picker.selectedIndex;
        if(action==='exit') return close();
        if(action==='compare') {
            comparing=!comparing;
            message(comparing?'显示网站原效果':'显示试片效果');
        } else {
            comparing=false;
            if(action==='layerReset') {
                const base=defaults();
                for(const [id] of groups[mode][layer][2]) draft[id]=base[id];
                message(groups[mode][layer][0]+'已重置');
            }
            if(action==='reset') { draft=defaults(); message(mode?'已重置浮窗参数':'已重置按钮参数'); }
            if(action==='save') {
                slots[i]={...draft};options();
                message(persist()?'已保存到预设 '+(i+1):'本机存储不可用');
            }
            if(action==='load' && slots[i]) {draft={...slots[i]};message('已载入预设 '+(i+1));}
            if(action==='apply'||action==='clear') {
                applied=action==='apply'?{...draft}:null;
                sync.checked=!!applied && !mode;
                message(persist()?(applied?(mode?'已应用 · 仅此浏览器，关闭轮盘后停用':'按钮已应用到本机'):'已恢复网站原效果'):'仅在此页生效');
            }
        }
        paint();
    });
    enter.onclick=open;
    knob.addEventListener('contextmenu',e=>e.preventDefault());
    knob.addEventListener('pointerdown',e=>{
        if(e.button!==0||!e.isPrimary) return;
        held=false;
        start=[e.clientX,e.clientY];
        clearTimeout(timer);
        timer=setTimeout(()=>{editing?close():open();held=true;},550);
    });
    knob.addEventListener('pointermove',e=>{
        if(start && Math.hypot(e.clientX-start[0],e.clientY-start[1])>4) clearTimeout(timer);
    });
    function finish() {
        clearTimeout(timer);
        if(editing && !panel.hidden) position();
    }
    knob.addEventListener('pointerup',finish);
    knob.addEventListener('pointercancel',finish);
    knob.addEventListener('lostpointercapture',finish);
    window.addEventListener('blur',()=>clearTimeout(timer));
    knob.addEventListener('click',e=>{
        if(!editing&&!held) return;
        e.stopImmediatePropagation();
        if(!held && (!start || !e.detail || Math.hypot(e.clientX-start[0],e.clientY-start[1])<=4)) showPanel(panel.hidden);
        held=false;
    },true);
    window.addEventListener('resize',()=>{
        if (desktop && innerWidth<=640 && editing) close();
        if (editing && !panel.hidden) position();
    });
    document.addEventListener('keydown',e=>{if(editing && e.key==='Escape') { e.stopPropagation(); close(); }},true);
    new MutationObserver(()=>{if(wheel.hidden)close();paint();}).observe(wheel,{attributes:true,attributeFilter:['hidden']});
    const settings=document.getElementById('settingsPanel');
    if(settings) new MutationObserver(()=>{if(editing && settings.classList.contains('is-open')) { showPanel(true); position(); }}).observe(settings,{attributes:true,attributeFilter:['class']});
    paint();
})();
