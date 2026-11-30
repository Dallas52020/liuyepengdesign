/* ============================================================
   背景 · ASCII 云雾（黑为主体，彩色只做点缀）
   - 每帧整幅重绘，无拖影、无残影
   - 形状由 3~5 团缓慢漂移的云团决定：每团是一个高斯密度核，
     再叠一层低频起伏把边缘打碎，屏幕中部更容易成团、四周自然收稀
   - 云团内部按浓度取概率显隐：核心几乎填满、边缘散开 → 字符聚在一起
   - 配色：黑 #101010 为主，蓝 #2C45F9 / 粉 #EC5BDD / 绿 #01EF7F /
     黄 #F4E451 / 红 #E83E25 只在少量格子点缀
   - 字形与颜色原地以很慢的节奏变化，不移动
   - 鼠标交互强：靠近的格子被点亮、换成高亮色、字形变重
   - 桌面端（≥1001px 且精确指针）启用；移动端隐藏；reduced-motion 画一帧静态
   ============================================================ */
(function () {
    'use strict';
    var canvas = document.getElementById('asciiCanvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var isDesktop = window.matchMedia('(min-width: 1001px) and (hover: hover)').matches;

    var COLORS = ['#101010', '#2C45F9', '#EC5BDD', '#01EF7F', '#F4E451', '#E83E25'];
    var GLYPHS = '.:-=+*#%@';

    var SCALE = 0.75;
    var CELL = 8;
    var FPS = 30;
    var MOUSE_R = 56;
    var THRESH = 0.21;      // 云雾等值面：越大云团越小越少
    var COLOR_RATIO = 0.09; // 彩色格子占比

    var W = 0, H = 0, DPR = 1, cols = 0, rows = 0;
    var mouse = { x: -99999, y: -99999, active: false };

    // 云团：4 团，各自缓慢漂移 + 呼吸式涨缩
    var BLOBS = 4;
    var blobs = [];

    function seeded(n) {
        var s = Math.sin(n * 12.9898) * 43758.5453;
        return s - Math.floor(s);
    }

    // 符号过渡用：越靠光标中心用越细的字符
    function smoothstep(e0, e1, x) {
        var t = (x - e0) / (e1 - e0);
        t = t < 0 ? 0 : (t > 1 ? 1 : t);
        return t * t * (3 - 2 * t);
    }

    function resize() {
        DPR = Math.min(window.devicePixelRatio || 1, 1.5);
        W = Math.max(2, Math.floor(window.innerWidth * SCALE));
        H = Math.max(2, Math.floor(window.innerHeight * SCALE));
        canvas.width = Math.floor(W * DPR);
        canvas.height = Math.floor(H * DPR);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        cols = Math.ceil(W / CELL);
        rows = Math.ceil(H / CELL);
        makeBlobs();
    }

    function makeBlobs() {
        blobs = [];
        // 均匀铺开的 4 团，避免都挤在边角，中间留空
        var spots = [
            [0.22, 0.26], [0.79, 0.31], [0.50, 0.76]
        ];
        for (var i = 0; i < spots.length; i++) {
            var j = seeded(i * 3.7 + 1.3) - 0.5;
            blobs.push({
                cx: spots[i][0] + j * 0.06,
                cy: spots[i][1] + j * 0.06,
                ax: 0.06 + seeded(i * 7.7) * 0.05,   // 横向漂移
                ay: 0.05 + seeded(i * 9.3) * 0.04,   // 纵向漂移
                rad: 0.29 + seeded(i * 6.1) * 0.05,  // 半径（占宽）
                breath: 0.14 + seeded(i * 8.7) * 0.10,
                phase: seeded(i * 11.3) * 6.28,
                speed: 0.10 + seeded(i * 12.7) * 0.08
            });
        }
    }

    function onMove(e) {
        var q = (e.touches && e.touches[0]) || e;
        mouse.x = (q.clientX / window.innerWidth) * W;
        mouse.y = (q.clientY / window.innerHeight) * H;
        mouse.active = true;
    }
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', function () { mouse.active = false; });

    // 云团密度：对各团取高斯核最大值，再乘低频起伏把边缘打碎
    function cloudAt(u, v, t) {
        var best = 0;
        for (var i = 0; i < blobs.length; i++) {
            var b = blobs[i];
            var cx = b.cx + Math.sin(t * b.speed + b.phase) * b.ax;
            var cy = b.cy + Math.cos(t * b.speed * 0.83 + b.phase * 1.4) * b.ay;
            var r = b.rad * (1 + Math.sin(t * b.speed * 0.6 + b.phase * 2.1) * b.breath);
            var dx = (u - cx) / r;
            var dy = (v - cy) / (r * 0.82);   // 稍扁，像云不是圆
            var d = Math.sqrt(dx * dx + dy * dy);
            var g = Math.exp(-d * d * 2.7);
            if (g > best) best = g;
        }
        if (best <= 0.001) return 0;
        // 低频起伏打碎边缘，让轮廓毛糙
        var n = Math.sin(u * 9.5 + t * 0.22) * Math.cos(v * 8.1 - t * 0.18)
              + Math.sin((u + v) * 6.4 + t * 0.15) * 0.6;
        var rag = 0.93 + n * 0.055;
        return best * rag;
    }

    function drawFrame(t) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, W, H);

        var fs = Math.round(CELL * 1.58);
        ctx.font = 'bold ' + fs + 'px "Courier New", ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        var R2 = MOUSE_R * MOUSE_R;

        for (var y = 0; y < rows; y++) {
            var cy = y * CELL + CELL * 0.5;
            var v = cy / H;
            for (var x = 0; x < cols; x++) {
                var cx = x * CELL + CELL * 0.5;
                var u = cx / W;

                var val = cloudAt(u, v, t);
                if (val <= THRESH) continue;

                var h = seeded(x * 7.31 + y * 11.97);
                var dens = (val - THRESH) / (0.62 - THRESH);
                if (dens > 1) dens = 1;
                if (h > dens * 1.05) continue;                   // 核心填满、边缘迅速化开

                var h2 = seeded(x * 3.77 + y * 5.13 + 11.3);
                var ci = 0;
                if (h2 < COLOR_RATIO) ci = 1 + (((h2 * 9973) | 0) % (COLORS.length - 1));

                var gi = (((seeded(x * 2.11 + y * 6.07) * GLYPHS.length) | 0
                    + Math.floor(t * 0.25 + h * 5)) % GLYPHS.length + GLYPHS.length) % GLYPHS.length;
                var glyph = GLYPHS.charAt(gi);
                var alpha = 0.34 + dens * 0.5;

                var fill = COLORS[ci];
                if (mouse.active) {
                    var mdx = cx - mouse.x, mdy = cy - mouse.y;
                    var rn = Math.sqrt(mdx * mdx + mdy * mdy) / MOUSE_R;
                    if (rn < 1.55) {
                        // ASCII 式过渡：只用字符本身的轻重来表现，不改颜色
                        // 中心最轻（几乎不成形 → 视觉上是空白/白），向外越来越重，最后接回云雾正常字符
                        var lv = smoothstep(0.05, 1.45, rn);
                        if (lv < 0.42) continue;                        // 正中心留空 → 白
                        glyph = GLYPHS.charAt(Math.min(GLYPHS.length - 1, (lv * (GLYPHS.length - 1)) | 0));
                    }
                }

                ctx.globalAlpha = alpha;
                ctx.fillStyle = fill;
                ctx.fillText(glyph, cx, cy);
            }
        }
        ctx.globalAlpha = 1;
    }

    var raf = 0, last = 0;
    function loop(now) {
        if (document.hidden) { raf = requestAnimationFrame(loop); return; }
        if (now - last < 1000 / FPS) { raf = requestAnimationFrame(loop); return; }
        last = now;
        drawFrame(now / 1000);
        raf = requestAnimationFrame(loop);
    }

    function start() {
        resize();
        if (!isDesktop) { canvas.style.display = 'none'; return; }
        canvas.style.display = 'block';
        if (reduceMotion) { drawFrame(0); return; }
        raf = requestAnimationFrame(loop);
    }

    var rt = 0;
    window.addEventListener('resize', function () {
        clearTimeout(rt);
        rt = setTimeout(function () {
            resize();
            if (!isDesktop || reduceMotion) drawFrame(0);
        }, 160);
    });
    document.addEventListener('visibilitychange', function () {
        if (!document.hidden && isDesktop && !reduceMotion) { last = 0; raf = requestAnimationFrame(loop); }
    });

    start();
})();
