/* 界面风格：设置 → 常用 里切换「拍立得 / 杂志」，只换样子，不改功能和数据 */
(function () {
    var KEY = 'pt-skin', SKINS = [['polaroid', '拍立得'], ['magazine', '杂志'], ['system', '系统相册']];
    function cur() { try { var v = localStorage.getItem(KEY); return SKINS.some(function (k) { return k[0] === v; }) ? v : 'polaroid'; } catch (e) { return 'polaroid'; } }
    function apply(s) { document.documentElement.dataset.skin = s; try { localStorage.setItem(KEY, s); } catch (e) { } }
    function row() {
        var s = cur();
        return '<div class="sub">界面风格</div><div class="skin-seg">' + SKINS.map(function (k) { return '<button type="button" data-skin="' + k[0] + '" class="' + (s === k[0] ? 'on' : '') + '">' + k[1] + '</button>'; }).join('') + '</div><div class="hint skin-hint">只换样子，功能和图片都不变，随时切回来。</div>';
    }
    function inject() {
        var box = document.querySelector('.page[data-page=set] .card[data-sec=more]');
        if (!box || box.querySelector('.skin-wrap')) return;
        var w = document.createElement('div'); w.className = 'skin-wrap'; w.innerHTML = row();
        box.insertBefore(w, box.firstChild);
        w.addEventListener('click', function (e) {
            var b = e.target.closest('[data-skin]'); if (!b) return;
            e.stopPropagation(); apply(b.dataset.skin);
            w.querySelectorAll('[data-skin]').forEach(function (x) { x.classList.toggle('on', x === b); });
        });
    }

    /* 之前是全屏的，点开大图等弹层后被系统退出了全屏，就在下一次点屏幕时再进回去 */
    var wasFull = false;
    document.addEventListener('fullscreenchange', function () { if (document.fullscreenElement) wasFull = true; });
    document.addEventListener('pointerup', function () {
        if (!wasFull || document.fullscreenElement || !document.documentElement.requestFullscreen) return;
        document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(function () { });
    }, true);
    apply(cur());
    function start() {
        var root = document.getElementById('pages'); if (!root) return;
        new MutationObserver(inject).observe(root, { childList: true, subtree: true });
        inject();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
