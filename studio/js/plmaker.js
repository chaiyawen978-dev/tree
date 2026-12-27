// 拍立得相机：照片从相机里吐出来、慢慢显影；可以写字、改小字，导出成拍立得图片
const CKEY = 'pt-pl-cap', OKEY = 'pt-plm-opt';
const FONTS = {
    hand: { name: '手写', css: '"Long Cang","Caveat","KaiTi","STKaiti",cursive', load: 'Long+Cang&family=Caveat:wght@500' },
    round: { name: '圆体', css: '"ZCOOL KuaiLe","Varela Round","PingFang SC","Microsoft YaHei",sans-serif', load: 'ZCOOL+KuaiLe&family=Varela+Round' },
    type: { name: '打字机', css: '"Special Elite","Courier New",ui-monospace,monospace', load: 'Special+Elite' },
};
const INKS = { black: '#1d1d1f', blue: '#24418f', red: '#b8322f', white: '#f5f5f5' };
const SIZES = { sq: { W: 1000, H: 1220, x: 60, y: 60, w: 880, h: 880 }, mini: { W: 1000, H: 1590, x: 70, y: 100, w: 860, h: 1160 } };

let fontsLinked = false;
function linkFonts() {
    if (fontsLinked) return; fontsLinked = true;
    const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=' + Object.values(FONTS).map(f => f.load).join('&family=') + '&display=swap';
    document.head.appendChild(l);
}
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const caps = () => { try { return JSON.parse(localStorage.getItem(CKEY) || '{}'); } catch (e) { return {}; } };
const dstr = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`; };

function shutter() {
    try {
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        const len = ac.sampleRate * 0.12, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
        const src = ac.createBufferSource(), g = ac.createGain(); g.gain.value = 0.5;
        src.buffer = buf; src.connect(g); g.connect(ac.destination); src.start();
        setTimeout(() => ac.close(), 400);
    } catch (e) { }
    try { navigator.vibrate && navigator.vibrate(30); } catch (e) { }
}

export async function openPlMaker(rec, deps) {
    linkFonts();
    const saved = (() => { try { return JSON.parse(localStorage.getItem(OKEY) || '{}'); } catch (e) { return {}; } })();
    const o = { size: saved.size || 'sq', frame: saved.frame || 'white', ink: saved.ink || 'black', font: saved.font || 'hand', text: caps()[rec.id] || '', small: dstr(rec.time) };
    const img = new Image(); const url = URL.createObjectURL(rec.blob); img.src = url;
    await img.decode().catch(() => { });

    const el = document.createElement('div'); el.id = 'plm';
    const seg = (k, opts) => `<div class="seg" data-pk="${k}">${opts.map(([v, n]) => `<button class="${o[k] === v ? 'on' : ''}" data-v="${v}">${n}</button>`).join('')}</div>`;
    el.innerHTML = `
      <div class="vw-h"><button class="xbtn" data-px>✕</button><b style="font-size:15px">拍立得</b><span style="width:34px"></span></div>
      <div class="plm-b">
        <div class="plm-stage">
          <div class="plm-cam"><i class="plm-lens"></i><i class="plm-flash"></i><i class="plm-btn"></i><i class="plm-slot"></i></div>
          <div class="plm-out"><canvas class="plm-cv"></canvas></div>
        </div>
        <div class="plm-ctl">
          <div class="lbl">写点什么</div><input class="inp" data-pt="text" maxlength="40" placeholder="比如：今天也很想你" value="${esc(o.text)}">
          <div class="lbl">小字</div><input class="inp" data-pt="small" maxlength="30" placeholder="日期或一句小字，空着就不显示" value="${esc(o.small)}">
          <div class="lbl">款式</div>${seg('size', [['sq', '经典方形'], ['mini', 'mini 竖版']])}
          <div class="lbl">相框</div>${seg('frame', [['white', '白'], ['black', '黑']])}
          <div class="lbl">笔色</div>${seg('ink', [['black', '黑'], ['blue', '蓝'], ['red', '红'], ['white', '白']])}
          <div class="lbl">字体</div>${seg('font', Object.entries(FONTS).map(([k, f]) => [k, f.name]))}
        </div>
      </div>
      <div class="plm-f"><button class="rb" data-pa="again">再拍一次</button><button class="rb" data-pa="album">存进相册</button><button class="rb dark" data-pa="save">保存到手机</button></div>`;
    document.body.appendChild(el);
    const cv = el.querySelector('.plm-cv'), ctx = cv.getContext('2d');
    let dev = 1, anim = 0;

    const fontReady = () => document.fonts ? Promise.all([document.fonts.load(`80px ${FONTS[o.font].css}`, o.text || '字'), document.fonts.load(`40px ${FONTS[o.font].css}`, o.small || '1')]).catch(() => { }) : Promise.resolve();
    function draw(c, k) {
        const S = SIZES[o.size]; c.canvas.width = S.W; c.canvas.height = S.H;
        c.fillStyle = o.frame === 'black' ? '#141414' : '#fbfbf9'; c.fillRect(0, 0, S.W, S.H);
        // 照片：居中裁剪铺满
        const r = Math.max(S.w / img.naturalWidth, S.h / img.naturalHeight), sw = S.w / r, sh = S.h / r;
        c.save(); c.beginPath(); c.rect(S.x, S.y, S.w, S.h); c.clip();
        c.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, S.x, S.y, S.w, S.h);
        if (k < 1) {   // 显影：先是一片深色，慢慢浮出来
            c.fillStyle = `rgba(38,34,30,${Math.pow(1 - k, 1.4)})`; c.fillRect(S.x, S.y, S.w, S.h);
            c.fillStyle = `rgba(150,120,80,${0.25 * (1 - k)})`; c.fillRect(S.x, S.y, S.w, S.h);
        }
        c.restore();
        c.strokeStyle = 'rgba(0,0,0,.06)'; c.lineWidth = 2; c.strokeRect(S.x, S.y, S.w, S.h);
        const ink = INKS[o.ink], bottom = S.y + S.h, area = S.H - bottom;
        c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
        if (o.text) {
            let fs = o.font === 'type' ? 64 : 84;
            c.font = `${fs}px ${FONTS[o.font].css}`;
            while (c.measureText(o.text).width > S.W - 120 && fs > 34) { fs -= 4; c.font = `${fs}px ${FONTS[o.font].css}`; }
            c.fillText(o.text, S.W / 2, bottom + area * (o.small ? 0.44 : 0.5));
        }
        if (o.small) {
            c.globalAlpha = 0.7; c.font = `${o.font === 'hand' ? 44 : 34}px ${FONTS[o.font].css}`;
            c.textAlign = 'right'; c.fillText(o.small, S.W - 70, bottom + area * 0.8); c.globalAlpha = 1;
        }
    }
    const redraw = () => draw(ctx, dev);
    function eject() {
        cancelAnimationFrame(anim);
        const out = el.querySelector('.plm-out');
        out.classList.remove('go'); void out.offsetWidth;
        dev = 0; redraw(); shutter();
        el.querySelector('.plm-cam').classList.remove('snap'); void out.offsetWidth; el.querySelector('.plm-cam').classList.add('snap');
        out.classList.add('go');
        const t0 = performance.now() + 900, D = 3200;
        const step = now => { dev = Math.max(0, Math.min(1, (now - t0) / D)); redraw(); if (dev < 1) anim = requestAnimationFrame(step); };
        anim = requestAnimationFrame(step);
    }
    const remember = () => {
        localStorage.setItem(OKEY, JSON.stringify({ size: o.size, frame: o.frame, ink: o.ink, font: o.font }));
        const c = caps(); if (o.text) c[rec.id] = o.text; else delete c[rec.id];
        try { localStorage.setItem(CKEY, JSON.stringify(c)); } catch (e) { }
    };
    async function exportBlob() {
        await fontReady();
        const c2 = document.createElement('canvas').getContext('2d'); draw(c2, 1);
        return await new Promise(res => c2.canvas.toBlob(res, 'image/png'));
    }
    const close = () => { cancelAnimationFrame(anim); remember(); URL.revokeObjectURL(url); el.remove(); };

    el.addEventListener('input', e => { const k = e.target.dataset.pt; if (!k) return; o[k] = e.target.value; redraw(); fontReady().then(redraw); });
    el.addEventListener('click', async e => {
        if (e.target.closest('[data-px]')) return close();
        const sb = e.target.closest('[data-pk] [data-v]');
        if (sb) {
            const k = sb.parentNode.dataset.pk; o[k] = sb.dataset.v;
            sb.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === sb));
            if (k === 'frame') { const inkSeg = el.querySelector('[data-pk=ink]'); const want = o.frame === 'black' ? 'white' : 'black'; if ((o.frame === 'black') !== (o.ink === 'white')) { o.ink = want; inkSeg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === want)); } }
            redraw(); fontReady().then(redraw); remember(); return;
        }
        const a = e.target.closest('[data-pa]')?.dataset.pa; if (!a) return;
        if (a === 'again') return eject();
        remember();
        const blob = await exportBlob(); if (!blob) return deps.toast('导出失败');
        if (a === 'save') { deps.saveBlob(blob, `polaroid_${Date.now()}.png`); deps.toast('已保存，去手机相册或下载里看'); }
        if (a === 'album') { await deps.toAlbum(blob); deps.toast('已存进相册'); }
    });
    await fontReady(); eject();
}
