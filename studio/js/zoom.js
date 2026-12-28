/* 大图双指放大：点大图全屏看，双指缩放、单指拖动、双击放大/还原，点空白或 ✕ 关闭 */
(function () {
    var css = '#zm{position:fixed;inset:0;z-index:200;background:#000;touch-action:none;overflow:hidden;display:flex;align-items:center;justify-content:center}'
        + '#zm img{max-width:100vw;max-height:100dvh;transform-origin:0 0;will-change:transform;user-select:none;-webkit-user-drag:none}'
        + '#zm .zx{position:absolute;top:calc(env(safe-area-inset-top,0px) + 12px);right:14px;width:38px;height:38px;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;font-size:17px;display:flex;align-items:center;justify-content:center;border:0}'
        + '#zm .zh{position:absolute;bottom:calc(env(safe-area-inset-bottom,0px) + 18px);left:0;right:0;text-align:center;color:rgba(255,255,255,.55);font-size:12px;pointer-events:none}';
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    document.addEventListener('click', function (e) {
        var im = e.target.closest && e.target.closest('#viewer .vw-img'); if (!im) return;
        e.preventDefault(); e.stopPropagation(); open(im.src);
    }, true);
    function open(src) {
        var box = document.createElement('div'); box.id = 'zm';
        box.innerHTML = '<img alt=""><button class="zx" type="button">✕</button><div class="zh">双指放大 · 双击放大 / 还原</div>';
        var img = box.querySelector('img'); img.src = src; document.body.appendChild(box);
        var s = 1, x = 0, y = 0, bx = 0, by = 0;   // 缩放、平移；bx/by 是图片初始位置
        var pts = {}, start = null, lastTap = 0, moved = false;
        function base() { var r = img.getBoundingClientRect(); bx = r.left - x; by = r.top - y; }
        function apply() { img.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')'; }
        function clamp() {
            if (s <= 1) { s = 1; x = 0; y = 0; return; }
            var w = img.offsetWidth * s, h = img.offsetHeight * s, W = innerWidth, H = innerHeight;
            var minX = Math.min(0, W - w) - bx, maxX = Math.max(0, W - w) - bx, minY = Math.min(0, H - h) - by, maxY = Math.max(0, H - h) - by;
            if (w <= W) x = (W - w) / 2 - bx; else x = Math.max(minX, Math.min(maxX, x));
            if (h <= H) y = (H - h) / 2 - by; else y = Math.max(minY, Math.min(maxY, y));
        }
        function zoomAt(cx, cy, ns) { ns = Math.max(1, Math.min(6, ns)); var px = (cx - bx - x) / s, py = (cy - by - y) / s; s = ns; x = cx - bx - px * s; y = cy - by - py * s; }
        img.onload = function () { base(); };
        if (img.complete) base();
        function close() { box.remove(); }
        box.querySelector('.zx').onclick = close;
        var list = function () { return Object.keys(pts).map(function (k) { return pts[k]; }); };
        box.addEventListener('pointerdown', function (e) {
            if (e.target.closest('.zx')) return;
            box.setPointerCapture(e.pointerId); pts[e.pointerId] = { x: e.clientX, y: e.clientY };
            var p = list(); moved = false;
            if (p.length === 2) start = { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), s: s, x: x, y: y, cx: (p[0].x + p[1].x) / 2, cy: (p[0].y + p[1].y) / 2 };
            else if (p.length === 1) start = { px: e.clientX, py: e.clientY, x: x, y: y };
        });
        box.addEventListener('pointermove', function (e) {
            if (!pts[e.pointerId]) return; pts[e.pointerId] = { x: e.clientX, y: e.clientY };
            var p = list(); if (!start) return;
            if (p.length >= 2 && start.d) {
                var d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), cx = (p[0].x + p[1].x) / 2, cy = (p[0].y + p[1].y) / 2;
                s = start.s; x = start.x; y = start.y; zoomAt(start.cx, start.cy, start.s * d / start.d);
                x += cx - start.cx; y += cy - start.cy; moved = true; apply();
            } else if (p.length === 1 && start.px !== undefined) {
                var dx = e.clientX - start.px, dy = e.clientY - start.py;
                if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
                if (s > 1) { x = start.x + dx; y = start.y + dy; apply(); }
            }
        });
        function up(e) {
            if (!pts[e.pointerId]) return; delete pts[e.pointerId];
            var p = list();
            if (!p.length) {
                clamp(); img.style.transition = 'transform .18s'; apply(); setTimeout(function () { img.style.transition = ''; }, 200);
                if (!moved && e.type === 'pointerup') {
                    var now = Date.now();
                    if (now - lastTap < 300) { lastTap = 0; clearTimeout(box._t); if (s > 1) { s = 1; x = 0; y = 0; } else zoomAt(e.clientX, e.clientY, 2.5); clamp(); img.style.transition = 'transform .2s'; apply(); setTimeout(function () { img.style.transition = ''; }, 220); }
                    else { lastTap = now; var onImg = e.target === img; box._t = setTimeout(function () { if (!onImg && s <= 1) close(); }, 300); }
                }
                start = null;
            } else if (p.length === 1) start = { px: p[0].x, py: p[0].y, x: x, y: y };
        }
        box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
        addEventListener('popstate', close, { once: true });
    }
})();
