/* 拍立得墙：相册多一种看法，图片像拍立得一样歪歪地贴在墙上，下面能写一句话（只加在外面，不改原来的功能和存储） */
(function () {
    var MKEY = 'pt-polaroid', CKEY = 'pt-pl-cap';
    function on() { try { return localStorage.getItem(MKEY) === '1'; } catch (e) { return false; } }
    function caps() { try { return JSON.parse(localStorage.getItem(CKEY) || '{}'); } catch (e) { return {}; } }
    function saveCap(id, t) { var c = caps(); if (t) c[id] = t; else delete c[id]; try { localStorage.setItem(CKEY, JSON.stringify(c)); } catch (e) { } }
    function tilt(id) { var h = 0; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0; return ((Math.abs(h) % 9) - 4) * 0.8; }

    var css = document.createElement('style');
    css.textContent = [
        
        '.pl-on .agrid{grid-template-columns:repeat(2,1fr)!important;gap:26px 18px!important;margin:6px 0 0!important;padding:4px 4px 10px!important}',
        '.pl-on .ait{aspect-ratio:auto!important;border-radius:3px!important;overflow:visible!important;background:#fff!important;padding:8px 8px 0!important;box-shadow:0 6px 18px rgba(0,0,0,.13),0 1px 3px rgba(0,0,0,.08)!important;transform:rotate(var(--pl-r,0deg));transition:transform .2s}',
        '.pl-on .ait:active{transform:rotate(0deg) scale(.98)}',
        '.pl-on .ait img{aspect-ratio:3/4!important;height:auto!important;border-radius:1px!important;display:block}',
        '.pl-on .ait .bd{display:none!important}',
        '.pl-on .ait .fv{top:12px!important;right:12px!important;bottom:auto!important}',
        '.pl-on .ait:before{content:"";position:absolute;left:50%;top:-9px;width:46px;height:16px;margin-left:-23px;background:rgba(235,228,210,.75);transform:rotate(-3deg);box-shadow:0 1px 2px rgba(0,0,0,.06);z-index:2;display:block!important}',
        '.pl-cap{display:block;min-height:34px;padding:7px 2px 9px;font-family:"Kaiti SC","STKaiti","KaiTi","Kaiti","Xingkai SC","Comic Sans MS",cursive;font-size:15px;line-height:1.3;color:#3a3a3c;text-align:center;outline:none;word-break:break-all;-webkit-user-select:text;user-select:text}',
        '.pl-cap:empty:before{content:attr(data-ph);color:#c7c7cc}',
        '.pl-on .agrid.picking .pl-cap{pointer-events:none}',
        'html[data-theme=dark] .pl-on .ait{background:#1c1c1e!important;box-shadow:0 6px 18px rgba(0,0,0,.5)!important}',
        'html[data-theme=dark] .pl-cap{color:#d1d1d6}'
    ].join('\n');
    document.head.appendChild(css);

    function apply() {
        var pg = document.querySelector('.page[data-page=album]');
        if (!pg) return;
        var hd = pg.querySelector('.hd');
        var chips = pg.querySelector('.chips');
        if (chips && !chips.querySelector('.pl-tg')) {
            var row = chips;
            var b = document.createElement('button');
            b.className = 'chip pl-tg pl-chip' + (on() ? ' on' : '');
            b.type = 'button';
            b.innerHTML = '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3.5" y="2.5" width="13" height="15" rx="1.5"/><rect x="6" y="5" width="8" height="7.5" rx=".5"/></svg>'; b.setAttribute('aria-label', on() ? '网格' : '拍立得');
            b.addEventListener('click', function (e) {
                e.stopPropagation();
                try { localStorage.setItem(MKEY, on() ? '0' : '1'); } catch (er) { }
                b.className = 'chip pl-tg pl-chip' + (on() ? ' on' : '');
                b.innerHTML = '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3.5" y="2.5" width="13" height="15" rx="1.5"/><rect x="6" y="5" width="8" height="7.5" rx=".5"/></svg>'; b.setAttribute('aria-label', on() ? '网格' : '拍立得');
                apply();
            });
            row.appendChild(b);
        }
        pg.classList.toggle('pl-on', on());
        var c = caps();
        pg.querySelectorAll('.agrid .ait').forEach(function (it) {
            var id = it.dataset.open || '';
            var cap = it.querySelector('.pl-cap');
            if (!on()) { if (cap) cap.remove(); it.style.removeProperty('--pl-r'); return; }
            it.style.setProperty('--pl-r', tilt(id) + 'deg');
            if (cap) return;
            cap = document.createElement('div');
            cap.className = 'pl-cap';
            cap.contentEditable = 'true';
            cap.dataset.ph = '写一句话…';
            cap.textContent = c[id] || '';
            ['click', 'pointerdown', 'touchstart'].forEach(function (ev) { cap.addEventListener(ev, function (e) { e.stopPropagation(); }); });
            cap.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); cap.blur(); } });
            cap.addEventListener('blur', function () { saveCap(id, cap.textContent.trim().slice(0, 40)); });
            it.appendChild(cap);
        });
    }
    var t; function soon() { clearTimeout(t); t = setTimeout(apply, 0); }
    function start() {
        var root = document.getElementById('pages'); if (!root) return;
        new MutationObserver(function (ms) {
            for (var i = 0; i < ms.length; i++) { var n = ms[i].target; if (n.closest && n.closest('.pl-cap')) continue; apply(); return; }
        }).observe(root, { childList: true, subtree: true });
        apply();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
