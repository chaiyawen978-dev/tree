/* 顶部固定：每个页面开头的标题、分页、分类标签钉在顶上，只滚下面的内容（不改原来的功能代码） */
(function () {
    function pin(pg) {
        if (!pg || pg.hidden) return;
        var cs0 = getComputedStyle(pg);
        if (!pg.dataset.pt) pg.dataset.pt = cs0.paddingTop;
        Array.prototype.slice.call(pg.children).forEach(function (e) { if (e.classList.contains('seg') && e.classList.contains('eng')) { var w = document.createElement('div'); w.className = 'pin-wrap'; pg.insertBefore(w, e); w.appendChild(e); w.dataset.mb = getComputedStyle(e).marginBottom; w.dataset.mt = getComputedStyle(e).marginTop; e.style.marginBottom = '0px'; e.style.marginTop = '0px'; } });
        var kids = [], c = pg.firstElementChild;
        while (c && (c.classList.contains('hd') || c.classList.contains('seg') || c.classList.contains('chips') || c.classList.contains('pin-wrap'))) { if (!c.hidden) kids.push(c); c = c.nextElementSibling; }
        if (!kids.length) return;
        pg.style.paddingTop = '0px';
        var top = 0;
        kids.forEach(function (k, i) {
            if (!k.dataset.mb) { k.dataset.mb = getComputedStyle(k).marginBottom; k.dataset.mt = getComputedStyle(k).marginTop; }
            k.style.position = 'sticky';
            k.style.top = top + 'px';
            k.style.zIndex = String(8 - i);
            k.style.background = 'var(--bg,#fff)';
            k.style.marginTop = '0px';
            k.style.marginBottom = '0px';
            var pt = (i === 0 ? parseFloat(pg.dataset.pt) : 0) + parseFloat(k.dataset.mt || 0);
            k.style.paddingTop = pt + 'px';
            k.style.paddingBottom = k.dataset.mb;
            var side = parseFloat(cs0.paddingLeft) || 20;
            k.style.marginLeft = -side + 'px'; k.style.marginRight = -side + 'px'; k.style.paddingLeft = side + 'px'; k.style.paddingRight = side + 'px';
            if (k.classList.contains('hd')) k.style.boxSizing = 'border-box';
            top += k.getBoundingClientRect().height;
        });
    }
    function all() { document.querySelectorAll('.page').forEach(pin); }
    var t; function soon() { clearTimeout(t); t = setTimeout(all, 0); }
    function start() {
        var root = document.getElementById('pages'); if (!root) return;
        new MutationObserver(function () { clearTimeout(t); all(); }).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
        window.addEventListener('resize', soon);
        document.addEventListener('fullscreenchange', function () { document.querySelectorAll('.page').forEach(function (p) { delete p.dataset.pt; p.style.paddingTop = ''; }); soon(); });
        all();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
