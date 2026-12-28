/* 有新版本时在顶部提示「点一下更新」，不用再划掉重开 */
(function () {
    var sig = function (list) { return list.map(function (u) { var m = String(u).match(/([\w.-]+\.(?:js|css))\?v=(\d+)/); return m ? m[1] + '=' + m[2] : ''; }).filter(Boolean).sort().join('|'); };
    var mine = '';
    function mySig() { return sig([].map.call(document.querySelectorAll('link[href*="?v="],script[src*="?v="]'), function (e) { return e.getAttribute('href') || e.getAttribute('src'); })); }
    var shown = false, busy = false;
    function check() {
        if (shown || busy || !navigator.onLine) return; busy = true;
        if (!mine) mine = mySig();
        fetch('index.html?chk=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
            busy = false; if (!t) return;
            var urls = []; t.replace(/(?:href|src)="([^"]*\?v=\d+)"/g, function (_, u) { urls.push(u); });
            var theirs = sig(urls);
            if (theirs && theirs !== mine) show();
        }).catch(function () { busy = false; });
    }
    function show() {
        shown = true;
        var b = document.createElement('button'); b.id = 'upd-bar'; b.type = 'button';
        b.innerHTML = '<span>有新版本</span><b>点一下更新</b>';
        b.onclick = function () {
            b.innerHTML = '<span>正在更新…</span>';
            var go = function () { location.replace(location.pathname + '?u=' + Date.now()); };
            if (window.caches && caches.keys) caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }).then(go, go); else go();
        };
        document.body.appendChild(b);
        requestAnimationFrame(function () { b.classList.add('show'); });
    }
    setTimeout(check, 4000);
    setInterval(check, 3 * 60 * 1000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
})();
