// 人物生图工作室：页面与状态
// GPT 和 NAI 各自独立：配置(cfg.gpt / cfg.nai)、草稿(draft.gpt / draft.nai)、预设(engine 字段)、生成记录(engine 字段)
import { DB, uid, askPersist, storageInfo } from './db.js';
import { GenError, makeThumb, shrinkImage, fmtTime, esc } from './util.js';
import { GPT_DEFAULTS, GPT_SIZES, GPT_QUALITY, gptGenerate, gptTest, gptListModels } from './gpt.js?v=13';
import { gptEdit, naiEdit, naiUpscale } from './edit.js?v=3';
import { makeZip, readZip, saveBlob } from './zip.js?v=2';
import { SOUNDS, playSound, setCustomSound, hasCustomSound, keepAudioAlive, keepAwake, wakeSupported, sleep } from './more.js?v=1';
import { openPlMaker } from './plmaker.js?v=1';
import { NAI_DEFAULTS, NAI_MODELS, NAI_SAMPLERS, NAI_NOISE, NAI_SIZES, naiGenerate, naiTest, naiListModels, naiFmt } from './nai.js?v=10';

const $ = (s, r = document) => r.querySelector(s);
const ENG = { gpt: 'gpt', nai: 'nai' };
const MODE = { char: 'char', user: 'user', duo: '双人', obj: '美食物品' };
const STYLE = { normal: '普通', chibi: 'Q版' }, FRAME = { normal: '露脸', body: '不露脸' };
const DEFAULT_CATS = ['人物外貌', '服装', '场景', '动作', '画风', '光影', '双人互动', '其他'];
const ENGINES = { gpt: { gen: gptGenerate, test: gptTest }, nai: { gen: naiGenerate, test: naiTest } };

const slot = () => ({ name: '', desc: '', refId: null, lock: true, strength: 0.8, fidelity: 1 });
const draftDefault = () => ({
    mode: 'char', pos: '', neg: '', style: 'normal', frame: 'normal',
    modes: {
        char: { char: slot(), scene: '' },
        user: { user: slot(), scene: '' },
        duo: { char: slot(), user: slot(), scene: '', interaction: '', swap: false, naiLock: 'char' },
        obj: { subject: '', scene: '' },   // 美食、物品、风景这种不要人的
    },
});

const S = {
    tab: 'gen', engine: 'gpt',
    cfg: { gpt: { ...GPT_DEFAULTS }, nai: { ...NAI_DEFAULTS } },
    draft: { gpt: draftDefault(), nai: draftDefault() },
    cats: { gpt: [...DEFAULT_CATS], nai: [...DEFAULT_CATS] },
    presets: [], images: [],
    pEngine: 'gpt', pCat: '全部', pSel: null,             // 预设页
    aMode: 'char', aSrc: 'all',                           // 相册页
    busy: false, ctl: null, t0: 0, last: null,            // 生成状态
    opt: null, apis: [], hist: { gpt: [], nai: [] },       // 常用功能：提醒/重试、接口预设、最近提示词
};
// 常用功能的默认值：出图响铃、生成时不息屏、失败自动重试
const OPT_DEFAULTS = { theme: 'light', snd: true, sndKey: 'drop', vol: 0.7, sndFail: true, wake: true, retry: true, retryN: 2, retryWait: 5, apiFallback: true, wm: false, wmText: '', wmPos: 0, wmSize: 3, wmAlpha: 60, meta: true };
S.opt = { ...OPT_DEFAULTS };
const saveOpt = () => DB.kvSet('opt', S.opt).catch(e => toast('保存失败：' + e.message));
const saveApis = () => DB.kvSet('apis', S.apis).catch(e => toast('保存失败：' + e.message));
const saveHist = () => DB.kvSet('hist', S.hist).catch(() => { });
// 接口预设只存「连接」这几项，生图参数不动
const API_KEYS = { gpt: ['base', 'key', 'model', 'mode'], nai: ['base', 'key', 'model', 'fmt'] };
const urlCache = new Map(); // id -> objectURL

/* ---------------- 持久化 ---------------- */
function merge(def, v) { if (!v || typeof v !== 'object') return def; const o = Array.isArray(def) ? v : { ...def }; if (!Array.isArray(def)) for (const k in v) o[k] = (def[k] && typeof def[k] === 'object' && !Array.isArray(def[k])) ? merge(def[k], v[k]) : v[k]; return o; }
let saveT = null;
function saveDraft() { clearTimeout(saveT); saveT = setTimeout(() => DB.kvSet('draft', S.draft).catch(e => toast('草稿保存失败：' + e.message)), 300); }
const saveCfg = () => DB.kvSet('cfg', S.cfg).catch(e => toast('设置保存失败：' + e.message));
const saveCats = () => DB.kvSet('cats', S.cats);

async function boot() {
    try {
        S.cfg = merge(S.cfg, await DB.kvGet('cfg'));
        S.draft = merge(S.draft, await DB.kvGet('draft'));
        S.cats = merge(S.cats, await DB.kvGet('cats'));
        S.engine = await DB.kvGet('engine', 'gpt');
        S.bkKey = await DB.kvGet('bkKey', true);
        S.presets = await DB.all('presets');
        S.images = (await DB.all('images')).map(stripBlob);
        S.opt = { ...OPT_DEFAULTS, ...(await DB.kvGet('opt', {})) };
        S.apis = await DB.kvGet('apis', []);
        S.hist = merge({ gpt: [], nai: [] }, await DB.kvGet('hist'));
        setCustomSound(await DB.kvGet('sndCustom', null));
    } catch (e) { toast('本地数据库打不开：' + e.message, 5000); }
    applyTheme();
    bindNav();
    renderAll();
}
// 外观：跟随系统 / 日间 / 夜间
const darkMQ = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
function applyTheme() {
    const t = (S.opt && S.opt.theme) === 'dark' ? 'dark' : 'light'; // 默认日间全白，只有自己切到夜间才变黑
    const dark = t === 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    try { localStorage.setItem('pt-theme', t); } catch (e) { }
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#000000' : '#ffffff';
}
// 切去别的 App 再回来时，安卓有时顶上空出一条：让浏览器重新铺满屏幕
(function () {
    const vp = document.querySelector('meta[name=viewport]'); if (!vp) return;
    const orig = vp.getAttribute('content');
    let t = 0;
    function refit() {
        clearTimeout(t);
        t = setTimeout(() => {
            vp.setAttribute('content', orig.replace(/,?\s*viewport-fit=cover/, ''));
            requestAnimationFrame(() => requestAnimationFrame(() => {
                vp.setAttribute('content', orig);
                const r = document.documentElement; r.style.height = window.innerHeight + 'px'; void r.offsetHeight; r.style.height = '';
                window.scrollTo(0, 0);
            }));
        }, 60);
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { refit(); setTimeout(refit, 500); } });
    window.addEventListener('pageshow', refit); window.addEventListener('focus', refit);
})();
// 全屏：装到桌面的会直接全屏；在浏览器里第一次点屏幕时也进全屏（藏掉顶上的时间栏）
function goFull() {
    const d = document.documentElement;
    if (document.fullscreenElement || matchMedia('(display-mode: fullscreen)').matches || !d.requestFullscreen) return;
    d.requestFullscreen({ navigationUI: 'hide' }).catch(() => { });
}
// 浏览器里调全屏会每次弹「从顶部拖动退出全屏」提示，所以不在浏览器里调；装到桌面后由 manifest 直接全屏
// 描述框跟着字数自动变高
function fitTA(t) { if (!t || t.tagName !== 'TEXTAREA' || !t.offsetParent) return; t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, window.innerHeight * 0.55) + 'px'; }
document.addEventListener('input', e => fitTA(e.target), true);
new MutationObserver(() => document.querySelectorAll('textarea.ta').forEach(fitTA)).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
if (darkMQ) { const f = () => applyTheme(); darkMQ.addEventListener ? darkMQ.addEventListener('change', f) : darkMQ.addListener(f); }
const stripBlob = r => { const { blob, ...rest } = r; return rest; }; // 列表里只留缩略图，原图需要时再取

/* ---------------- 通用 UI ---------------- */
let toastT;
function toast(msg, ms = 2200) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms); }

function openSheet(title, html, onBind) {
    const sh = $('#sheet'), mk = $('#sheet-mask');
    sh.innerHTML = `<div class="sh-h"><b>${esc(title)}</b><button class="xbtn" data-x>✕</button></div><div class="sh-b">${html}</div>`;
    sh.hidden = false; mk.hidden = false;
    // 等一帧再显示 + 遮罩延迟可点，避免打开时的那次点击穿透
    mk.style.pointerEvents = 'none';
    requestAnimationFrame(() => { sh.classList.add('show'); mk.classList.add('show'); });
    setTimeout(() => { mk.style.pointerEvents = ''; }, 400);
    sh.querySelector('[data-x]').onclick = closeSheet;
    mk.onclick = closeSheet;
    onBind && onBind(sh);
}
function closeSheet() {
    const sh = $('#sheet'), mk = $('#sheet-mask');
    sh.classList.remove('show'); mk.classList.remove('show');
    setTimeout(() => { if (!sh.classList.contains('show')) { sh.hidden = true; mk.hidden = true; sh.innerHTML = ''; } }, 260);
}
function confirmBox(text, okText = '确定', danger = true) {
    return new Promise(res => {
        let done = false;
        openSheet('请确认', `<div style="font-size:14.5px;margin:4px 2px 16px">${esc(text)}</div><div class="grid2"><button class="rb" data-n style="height:44px;background:var(--fill);box-shadow:inset 0 0 0 1px var(--bd);border-radius:12px">取消</button><button class="rb dark" data-y style="height:44px;${danger ? 'background:#c0473c' : ''}">${esc(okText)}</button></div>`, sh => {
            sh.querySelector('[data-n]').onclick = () => { done = true; closeSheet(); res(false); };
            sh.querySelector('[data-y]').onclick = () => { done = true; closeSheet(); res(true); };
            const x = sh.querySelector('[data-x]'); x.onclick = () => { if (!done) res(false); closeSheet(); };
            $('#sheet-mask').onclick = () => { if (!done) res(false); closeSheet(); };
        });
    });
}

function bindNav() {
    $('#nav').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); });
}
function go(tab) {
    S.tab = tab;
    document.querySelectorAll('#nav [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    document.querySelectorAll('.page').forEach(p => p.hidden = p.dataset.page !== tab);
    renderPage(tab);
}
function renderAll() { go(S.tab); }
function renderPage(tab) { ({ gen: renderGen, preset: renderPreset, album: renderAlbum, set: renderSet })[tab](); }

async function refURL(id) {
    if (!id) return '';
    if (urlCache.has('r' + id)) return urlCache.get('r' + id);
    const r = await DB.get('refs', id);
    if (!r) return '';
    const u = URL.createObjectURL(r.blob); urlCache.set('r' + id, u); return u;
}
function thumbURL(rec) {
    if (urlCache.has('t' + rec.id)) return urlCache.get('t' + rec.id);
    const u = URL.createObjectURL(rec.thumb); urlCache.set('t' + rec.id, u); return u;
}

/* =================================================================
   生图页
   ================================================================= */
const D = () => S.draft[S.engine];
const M = () => D().modes[D().mode];

function personCard(role, p, mode) {
    const eng = S.engine;
    const duo = mode === 'duo';
    const ph = eng === 'gpt' ? '用自然语言描述：外貌、发型、气质…' : 'tag 写法：1girl, long silver hair, red eyes…';
    let lockUI = '';
    if (eng === 'nai' && duo) {
        lockUI = `<div class="rng"><span>强度</span><input type="range" min="0" max="1" step="0.05" value="${p.strength}" data-f="strength" data-role="${role}"><em>${(+p.strength).toFixed(2)}</em></div>
          <div class="rng"><span>保真度</span><input type="range" min="0" max="1" step="0.05" value="${p.fidelity}" data-f="fidelity" data-role="${role}"><em>${(+p.fidelity).toFixed(2)}</em></div>`;
    } else {
        lockUI = `<div class="line"><span>锁脸</span><label class="sw"><input type="checkbox" data-f="lock" data-role="${role}" ${p.lock ? 'checked' : ''}><i></i></label></div>`
            + (p.lock ? (eng === 'gpt'
                ? `<div class="rng"><span>相似度</span><input type="range" min="0" max="1" step="0.05" value="${p.strength}" data-f="strength" data-role="${role}"><em>${(+p.strength).toFixed(2)}</em></div>`
                : `<div class="rng"><span>强度</span><input type="range" min="0" max="1" step="0.05" value="${p.strength}" data-f="strength" data-role="${role}"><em>${(+p.strength).toFixed(2)}</em></div>
                   <div class="rng"><span>保真度</span><input type="range" min="0" max="1" step="0.05" value="${p.fidelity}" data-f="fidelity" data-role="${role}"><em>${(+p.fidelity).toFixed(2)}</em></div>`) : '');
    }
    const noRef = p.lock && !p.refId && !(eng === 'nai' && duo);
    return `<div class="card" data-person="${role}" data-sec="${role}">
      <div class="card-t"><b><span class="tag dark">${role}</span><span class="tag">${role === 'char' ? '角色' : role === 'char2' ? '角色2' : '我'}</span></b>${role === 'char2' ? `<button class="lnk" data-act="delChar2">去掉这个人</button>` : duo ? `<span>${role === 'char' && !M().char2 ? `<button class="lnk" data-act="addChar2">＋ 再加一个 char</button>　` : ''}<button class="lnk" data-act="pull" data-role="${role}">从单人模式带入</button></span>` : ''}</div>
      <div class="person">
        <div class="refbox ${p.refId ? 'has' : ''}" data-refbox="${role}">
          ${p.refId ? `<img data-refimg="${p.refId}" alt=""><button class="refx" data-act="unref" data-role="${role}">✕</button>` : `<div class="plus">＋</div>参考图<input type="file" accept="image/*" data-upload="${role}">`}
          <div class="reflib"><button data-act="refpick" data-role="${role}">图库</button>${p.refId ? `<button data-act="refsave" data-role="${role}">存入</button>` : ''}</div>
        </div>
        <div class="pr">
          <input class="inp" placeholder="名字（可不填）" value="${esc(p.name)}" data-f="name" data-role="${role}">
          ${lockUI}
          ${noRef ? '<div class="hint warn">锁脸要先传参考图</div>' : ''}
        </div>
      </div>
      <div class="lbl" style="margin-top:14px">${(eng === 'nai' && duo ? M().naiLock === 'none' || M().naiLock !== role : !p.lock) ? '外貌描述（不锁脸，就按这里画）' : '人物描述'}</div>
      <textarea class="ta sm" placeholder="${ph}" data-f="desc" data-role="${role}">${esc(p.desc)}</textarea>
    </div>`;
}

/* 分区切换：一次只显示一块，不用往下滑 */
function secTabs(key, list, cur) {
    return `<div class="seg sec" data-seg="${key}">${list.map(([k, t]) => `<button class="${cur === k ? 'on' : ''}" data-v="${k}">${t}</button>`).join('')}</div>`;
}
function applySec(pg, cur) {
    pg.querySelectorAll('[data-sec]').forEach(el => { el.hidden = el.dataset.sec !== cur; });
}

function renderGen() {
    const pg = $('.page[data-page=gen]');
    const d = D(), m = M(), eng = S.engine, mode = d.mode;
    const sceneph = eng === 'gpt' ? '在哪里、什么时间、什么氛围…' : 'tag：indoors, night, rain…';
    // 双人：互动和场景合成一个框（旧的互动内容并进场景里）
    if (mode === 'duo' && (m.interaction || '').trim()) { m.scene = [m.interaction.trim(), (m.scene || '').trim()].filter(Boolean).join('\n'); m.interaction = ''; saveDraft(); }
    const scenePh = mode === 'duo' ? (eng === 'gpt' ? '两人在做什么、站位、眼神，在哪里、什么氛围…' : 'tag：holding hands, looking at each other, indoors, night…') : sceneph;
    let people = '';
    if (mode === 'obj') people = `<div class="card" data-sec="obj"><div class="card-t"><b>画什么</b></div>
        <textarea class="ta" placeholder="${eng === 'gpt' ? '比如：一份草莓奶油松饼，淋着蜂蜜，木桌上，俯拍' : 'tag：food, strawberry, pancake, cream, honey, wooden table, from above'}" data-f="subject">${esc(m.subject || '')}</textarea>
        <div class="hint">不画人，只画美食、物品、风景这些。想让画面里有人就切回 char / user。</div></div>`;
    else if (mode === 'char') people = personCard('char', m.char, mode);
    else if (mode === 'user') people = personCard('user', m.user, mode);
    else {
        people = personCard('char', m.char, mode) + (m.char2 ? personCard('char2', m.char2, mode) : '') + personCard('user', m.user, mode);
        if (eng === 'nai') people += `<div class="card" data-sec="scene"><div class="card-t"><b>双人设置</b></div>
          ${eng === 'nai' ? `<div class="lbl">锁脸对象</div>
            <div class="seg" data-seg="naiLock">${['char', ...(m.char2 ? ['char2'] : []), 'user', 'none'].map(k => `<button class="${m.naiLock === k ? 'on' : ''}" data-v="${k}">${{ char: '锁 char', char2: '锁 char2', user: '锁 user', none: '都不锁' }[k]}</button>`).join('')}</div>
            <div class="hint">NAI 同时用两张角色参考会把两个人的脸混在一起，所以双人一次只锁一个人的脸，另一个人靠各自的描述分开（每人单独一段提示词、单独一个位置）。</div>
            <div class="line" style="margin-top:8px"><span>位置</span><button class="chip" data-act="swap">${m.char2 ? (m.swap ? 'user 左 · char2 中 · char 右' : 'char 左 · char2 中 · user 右') : (m.swap ? 'user 左 · char 右' : 'char 左 · user 右')} ⇄</button></div>`
                : `<div class="hint">两张参考图会按「图1 = char、图2 = user」发给 GPT，并写明每个人的脸只能来自自己的参考图。</div>`}
        </div>`;
    }
    const last = S.last && S.last.engine === eng ? S.last : null;
    let res = '';
    if (S.busy && S.busyEngine === eng) res = `<div class="card result" data-sec="res"><div class="pending">${S.queue ? `${esc(S.queue.title)} 第 ${S.queue.i + 1} / ${S.queue.n} 组${S.queue.cur ? '：' + esc(S.queue.cur) : ''}<br>` : ''}正在生成${S.need > 1 ? ` 第 ${Math.min(S.got + 1, S.need)} / ${S.need} 张` : ''}${S.retryMsg ? `<br>${esc(S.retryMsg)}` : ''}，可以先去别的页面</div></div>`;
    else if (last?.error) res = `<div class="card" data-sec="res"><div class="err"><b>${esc(last.error.message)}</b>${last.error.detail ? `<pre>${esc(last.error.detail)}</pre>` : ''}</div>${last.error.retry ? '<div class="pact"><button class="pri" data-act="gen">重试</button></div>' : ''}</div>`;
    else if (last?.recs?.length) res = `<div class="card result" data-sec="res">
        <div class="rs">${last.recs.map((r, i) => `<div class="ri"><img src="${thumbURL(r)}" data-open="${r.id}" alt="">${last.recs.length > 1 ? `<button class="rx" data-act="dropRes" data-id="${r.id}">✕</button><span class="rn">${r.label ? esc(r.label) : `${i + 1}/${last.recs.length}`}</span>` : (r.label ? `<span class="rn">${esc(r.label)}</span>` : '')}${r.low ? `<button class="rhi" data-act="hires" data-id="${r.id}">满意，出大图</button>` : ''}</div>`).join('')}</div>
        ${last.cmp ? '<div class="pact" style="border-top:0;padding-top:4px"><button class="pri" data-act="cmpView">并排对比</button></div>' : ''}${last.recs.some(r => r.low) ? '<div class="hint">这是低清预览，挑满意的点「出大图」。</div>' : ''}
        <div class="ok"><span>已存 ${last.recs.length} 张到 ${MODE[last.recs[0].mode]} 相册${last.recs.length > 1 ? ' · 左右滑，✕ 掉不要的' : ''}</span>${last.recs.length === 1 ? `<button class="lnk" data-open="${last.recs[0].id}">查看大图</button>` : ''}</div>
        ${last.fail ? `<div class="hint warn">有 ${last.fail} 张没出来：${esc(last.failMsg || '')}</div>` : ''}</div>`;

    const secs = (mode === 'duo' ? [['char', 'char'], ...(m.char2 ? [['char2', 'char2']] : []), ['user', 'user']] : mode === 'obj' ? [['obj', '画什么']] : [[mode, '人物']]).concat([['scene', mode === 'duo' ? '互动场景' : '场景'], ['prompt', eng === 'nai' ? '画师串' : '提示词']]);
    if (res) secs.push(['res', '结果']);
    if (!secs.some(([k]) => k === S.gsec)) S.gsec = secs[0][0];
    pg.innerHTML = `
      <div class="hd"><div><h1>生图</h1><button class="hd-sub hd-api" data-act="apiSwitch">${esc(apiLabel(eng))} ⌄</button></div>
      <div class="row hd-r"><button class="thm" data-act="theme" aria-label="日间/夜间" title="现在是${document.documentElement.dataset.theme === 'dark' ? '夜间' : '日间'}">${document.documentElement.dataset.theme !== 'dark' ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>'}</button>
      <div class="seg eng" data-seg="engine">${['gpt', 'nai'].map(k => `<button class="${eng === k ? 'on' : ''}" data-v="${k}">${ENG[k]}</button>`).join('')}</div></div></div>
      ${secTabs('gsec', secs, S.gsec)}
      ${res}
      ${people}
      <div class="card" data-sec="scene">
        <div class="card-t"><b>${mode === 'duo' ? '互动场景' : '场景'}</b></div>
        <textarea class="ta sm" placeholder="${scenePh}" data-f="scene">${esc(m.scene)}</textarea>
        <div class="pact"><button data-act="sceneHist">找回以前写的</button></div>
      </div>
      <div class="card" data-sec="prompt">
        <div class="card-t"><b>${eng === 'nai' ? '画师串' : '提示词'} <span class="tag">${ENG[eng]}</span></b><span class="row" style="gap:14px"><button class="lnk" data-act="hist">最近用过</button><button class="lnk" data-act="pickPreset">${eng === 'nai' ? '添加画师串' : '从预设添加'}</button></span></div>
        ${eng === 'nai' ? `<div class="lbl">画师串</div>
        <textarea class="ta" placeholder="artist:ningen_mame, 1.2::artist:ciloranko::, artist:wlop" data-f="pos">${esc(d.pos)}</textarea>` : `<div class="lbl">正面提示词</div>
        <textarea class="ta" placeholder="画风、细节、镜头…（GPT 用自然语言）" data-f="pos">${esc(d.pos)}</textarea>
        <div class="lbl">负面提示词</div>
        <textarea class="ta sm" placeholder="不想出现的东西（会写成「避免…」发给 GPT）" data-f="neg">${esc(d.neg)}</textarea>`}
        <div class="pact"><button data-act="queue">批量排队</button><button data-act="compare">对比模式</button><button data-act="savePreset">${eng === 'nai' ? '存为画师串' : '存为预设'}</button><button data-act="promptHist">找回以前写的</button><button data-act="clearPrompt">清空提示词</button></div>
      </div>
      <div id="genbar">${S.busy ? '' : `<button class="gn gs" data-act="opts">${esc(optsLabel(d))}</button>`}<button class="gb ${S.busy ? 'busy' : ''}" data-act="${S.busy ? 'cancel' : 'gen'}">${S.busy ? `<span class="spin"></span>生成中 <small id="gen-sec">${Math.round((Date.now() - S.t0) / 1000)}s · 点我取消</small>` : `生成 ${MODE[mode]}${(d.count || 1) > 1 ? ` · ${d.count} 张` : ''}${d.lowres ? ' · 低清' : ''}`}</button></div>`;
    applySec(pg, S.gsec);
    pg.querySelectorAll('[data-refimg]').forEach(async im => { im.src = await refURL(im.dataset.refimg); });
}

// 「更多」：美食物品、Q版、不露脸这些不常用的放一起，点开再选；以后加的也放这里
function extraOn(d) {
    const on = [];
    if (d.mode === 'obj') on.push('美食物品');
    if ((d.style || 'normal') !== 'normal') on.push(STYLE[d.style]);
    if (d.mode !== 'obj' && (d.frame || 'normal') !== 'normal') on.push(FRAME[d.frame]);
    return on;
}
function extraBtn(d) {
    const on = extraOn(d);
    return `<button class="xtra ${on.length ? 'on' : ''}" data-act="extra">${on.length ? esc(on.join(' ')) : '更多'} ⌄</button>`;
}
// 生成前再选：画什么（char / user / 双人 / 美食物品）、张数、尺寸、画风、脸，全在一个弹层里
function optsLabel(d) {
    const m = d.mode === 'duo' ? (d.modes.duo.char2 ? '三人' : '双人') : MODE[d.mode] || d.mode;
    const ex = extraOn(d).filter(x => x !== '美食物品');
    return [m, sizeShort(), (d.count || 1) > 1 ? `×${d.count}` : '', ...ex, d.mode !== 'obj' && !lockState(d) ? '不锁脸' : '', d.lowres ? '低清预览' : ''].filter(Boolean).join('  ') + ' ⌄';
}
// 一键锁脸 / 不锁脸：作用于当前模式里的每个人
function peopleOf(d) { const m = d.modes[d.mode]; return d.mode === 'obj' ? [] : d.mode === 'duo' ? [m.char, m.char2, m.user].filter(Boolean) : [m[d.mode]]; }
function lockState(d) { const m = d.modes[d.mode]; if (S.engine === 'nai' && d.mode === 'duo') return m.naiLock !== 'none'; return peopleOf(d).some(p => p.lock); }
function setLockAll(d, on) {
    const m = d.modes[d.mode];
    peopleOf(d).forEach(p => { p.lock = on; });
    if (d.mode === 'duo') m.naiLock = on ? (m._naiLockWas && m._naiLockWas !== 'none' ? m._naiLockWas : 'char') : (m.naiLock !== 'none' ? (m._naiLockWas = m.naiLock, 'none') : 'none');
    toast(on ? '已锁脸（要传参考图）' : '不锁脸：按每个人写的外貌来画');
}
function openOpts() {
    const row = (title, key, opts, cur) => `<div class="lbl">${title}</div><div class="seg xopt" data-o2="${key}">${opts.map(([k, t]) => `<button class="${String(cur) === String(k) ? 'on' : ''}" data-v="${esc(k)}">${esc(t)}</button>`).join('')}</div>`;
    const body = () => {
        const d = D();
        return row('画什么', 'mode', [['char', 'char'], ['user', 'user'], ['duo', 'char + user'], ['obj', '美食物品']], d.mode)
            + row('张数', 'count', [[1, '1 张'], [2, '2 张'], [3, '3 张'], [4, '4 张']], d.count || 1)
            + row('尺寸', 'size', sizeOpts().map(([v, t]) => [v, t.replace(/\s*\d+×\d+$/, '')]), sizeCur())
            + row('画风', 'style', Object.entries(STYLE), d.style || 'normal')
            + (d.mode === 'obj' ? '' : row('脸', 'frame', Object.entries(FRAME), d.frame || 'normal'))
            + (d.mode === 'obj' ? '' : row('锁脸', 'lockAll', [['on', '锁脸'], ['off', '不锁脸，按外貌画']], lockState(d) ? 'on' : 'off'))
            + row('预览', 'lowres', [['off', '直接出大图'], ['on', '先出低清小图']], d.lowres ? 'on' : 'off')
            + `<div class="hint">${S.engine === 'nai' ? '低清：先用一半左右的尺寸出图看构图，满意再点「出大图」，会按这张图放大重画，构图不变。' : '低清：先用 low 质量出图看构图，满意再点「出大图」，按这张图重画成高清，构图不变。'}</div>`;
    };
    openSheet('生成什么', `<div id="o2-body">${body()}</div><button class="gb" data-o2go style="width:100%;margin-top:18px">好了</button>`, sh => {
        sh.querySelector('.sh-b').onclick = e => {
            if (e.target.closest('[data-o2go]')) { closeSheet(); return; }
            const b = e.target.closest('[data-o2] button'); if (!b) return;
            const k = b.closest('[data-o2]').dataset.o2, v = b.dataset.v, d = D();
            if (k === 'mode') { d.mode = v; if (v !== 'obj') d.lastMode = v; }
            else if (k === 'count') d.count = +v;
            else if (k === 'lockAll') setLockAll(d, v === 'on');
            else if (k === 'lowres') d.lowres = v === 'on';
            else if (k === 'size') { if (S.engine === 'nai') { const [w, h] = v.split('x').map(Number); S.cfg.nai.width = w; S.cfg.nai.height = h; } else S.cfg.gpt.size = v; saveCfg(); }
            else d[k] = v;
            saveDraft(); renderGen();
            sh.querySelector('#o2-body').innerHTML = body();
        };
    });
}
function openExtra() {
    const row = (title, key, opts, cur) => `<div class="lbl">${title}</div><div class="seg mini xopt" data-x="${key}">${opts.map(([k, t]) => `<button class="${cur === k ? 'on' : ''}" data-v="${k}">${t}</button>`).join('')}</div>`;
    const body = () => {
        const d = D();
        return row('画什么', 'kind', [['person', '人物'], ['obj', '美食物品']], d.mode === 'obj' ? 'obj' : 'person')
            + row('画风', 'style', Object.entries(STYLE), d.style || 'normal')
            + (d.mode === 'obj' ? '' : row('脸', 'frame', Object.entries(FRAME), d.frame || 'normal'))
            + '<div class="hint" style="margin-top:14px">选完直接生效，关掉就行。</div>';
    };
    openSheet('更多', `<div id="x-body">${body()}</div>`, sh => {
        sh.querySelector('.sh-b').onclick = e => {
            const b = e.target.closest('[data-x] button'); if (!b) return;
            const k = b.closest('[data-x]').dataset.x, v = b.dataset.v, d = D();
            if (k === 'kind') d.mode = v === 'obj' ? 'obj' : (d.lastMode && d.lastMode !== 'obj' ? d.lastMode : 'char');
            else d[k] = v;
            saveDraft(); renderGen();
            sh.querySelector('#x-body').innerHTML = body();
        };
    });
}

// 生图页直接选尺寸
function sizeOpts() {
    if (S.engine === 'nai') return NAI_SIZES.map(([w, h, t]) => [`${w}x${h}`, t]);
    return GPT_SIZES.map(o => Array.isArray(o) ? o : [o, o]);
}
function sizeCur() { return S.engine === 'nai' ? `${S.cfg.nai.width}x${S.cfg.nai.height}` : String(S.cfg.gpt.size); }
function sizeShort() {
    const cur = sizeCur(), hit = sizeOpts().find(([v]) => v === cur);
    const t = hit ? hit[1] : cur;
    const m = t.match(/\d+:\d+/); if (m) return m[0];
    if (cur === 'auto') return '自动';
    const [w, h] = cur.split('x').map(Number); if (!w || !h) return t;
    const g = (a, b) => b ? g(b, a % b) : a, k = g(w, h); return `${w / k}:${h / k}`;
}
function pickSize() {
    const cur = sizeCur();
    openSheet('尺寸', sizeOpts().map(([v, t]) => `<div class="opt" data-sz="${esc(v)}"><div class="ot"><b>${esc(t)}</b></div>${v === cur ? '<span class="tag dark">✓</span>' : ''}</div>`).join(''), sh => {
        sh.querySelector('.sh-b').onclick = e => {
            const o = e.target.closest('[data-sz]'); if (!o) return;
            const v = o.dataset.sz;
            if (S.engine === 'nai') { const [w, h] = v.split('x').map(Number); S.cfg.nai.width = w; S.cfg.nai.height = h; }
            else S.cfg.gpt.size = v;
            saveCfg(); closeSheet(); renderGen(); toast('尺寸已换');
        };
    });
}

// 参考图库：存起来、改名字，任何能传参考图的地方都能直接点选
async function libRefs(role) { return (await DB.all('refs')).filter(r => r.saved && (!r.role || !role || r.role === role)).sort((a, b) => (b.time || 0) - (a.time || 0)); }
function askRefName(title, def = '') {
    return new Promise(res => {
        let done = false;
        openSheet(title, `<input class="inp" data-nm value="${esc(def)}" placeholder="比如：江寂川、我、蒋见青"><div class="grid2" style="margin-top:14px"><button class="rb" data-n style="height:44px">取消</button><button class="rb dark" data-y style="height:44px">保存</button></div>`, sh => {
            const inp = sh.querySelector('[data-nm]'); setTimeout(() => inp.focus(), 300);
            const end = v => { if (done) return; done = true; closeSheet(); res(v); };
            sh.querySelector('[data-n]').onclick = () => end(null);
            sh.querySelector('[data-y]').onclick = () => end(inp.value.trim());
            sh.querySelector('[data-x]').onclick = () => end(null);
            $('#sheet-mask').onclick = () => end(null);
        });
    });
}
async function saveRefToLib(id, role) {
    if (!id) return;
    const r = await DB.get('refs', id); if (!r) return toast('这张参考图找不到了');
    const name = await askRefName(`存入 ${role} 图库`, r.name || ''); if (name === null) return;
    r.saved = true; if (role) r.role = role; r.name = name || '未命名'; await DB.put('refs', r); toast(`已存入 ${role || ''} 图库`);
}
async function openRefLib(role, target = role) {
    const draw = async () => {
        const list = await libRefs(role);
        return (list.length ? `<div class="rlib">${list.map(r => `<div class="rli" data-use="${r.id}"><img data-refimg="${r.id}" alt=""><b>${esc(r.name || '未命名')}</b><span><button data-ren="${r.id}">改名</button>${role === 'char' || role === 'user' ? `<button data-mv="${r.id}">${r.role ? '移到' : '归到'} ${r.role ? (role === 'char' ? 'user' : 'char') : role}</button>` : ''}<button data-rdel="${r.id}">移除</button></span></div>`).join('')}</div>`
            : `<div class="empty" style="padding:30px 10px">这里还没有 ${role} 的参考图。传好参考图后点下面的「存入」，或者直接在这里添加。</div>`)
            + `<label class="gb ghost" style="margin-top:14px">添加图片到图库<input type="file" accept="image/*" data-libup hidden></label>`;
    };
    const paint = async sh => { sh.querySelector('#rl-body').innerHTML = await draw(); sh.querySelectorAll('#rl-body [data-refimg]').forEach(async im => { im.src = await refURL(im.dataset.refimg) || ''; }); };
    openSheet(`${role} 图库`, '<div id="rl-body"></div>', sh => {
        paint(sh);
        const b = sh.querySelector('.sh-b');
        b.onclick = async e => {
            const mv = e.target.closest('[data-mv]');
            if (mv) { e.stopPropagation(); const r = await DB.get('refs', mv.dataset.mv); r.role = r.role ? (role === 'char' ? 'user' : 'char') : role; await DB.put('refs', r); paint(sh); toast(`已放进 ${r.role} 图库`); return; }
            const rn = e.target.closest('[data-ren]'), rd = e.target.closest('[data-rdel]'), u = e.target.closest('[data-use]');
            if (rn) { e.stopPropagation(); const r = await DB.get('refs', rn.dataset.ren); const n = await askRefName('改名字', r.name || ''); if (n !== null) { r.name = n || '未命名'; await DB.put('refs', r); } openRefLib(role, target); return; }
            if (rd) { e.stopPropagation(); const r = await DB.get('refs', rd.dataset.rdel); r.saved = false; await DB.put('refs', r); paint(sh); toast('已从图库移除'); return; }
            if (u) { const pp = M()[target]; pp.refId = u.dataset.use; const rr = await DB.get('refs', u.dataset.use); if (rr && rr.name && rr.name !== '未命名' && !(pp.name || '').trim()) pp.name = rr.name; saveDraft(); closeSheet(); renderGen(); toast('已换上参考图'); }
        };
        b.onchange = async e => {
            const t = e.target; if (t.dataset.libup === undefined) return;
            const f = t.files && t.files[0]; t.value = ''; if (!f) return;
            if (!f.type.startsWith('image/')) return toast('请选择图片文件');
            const blob = await shrinkImage(f), id = uid();
            const name = await askRefName('给这张参考图起个名字', ''); 
            await DB.put('refs', { id, blob, time: Date.now(), saved: true, role, name: name || '未命名' });
            openRefLib(role, target);
        };
    });
}

function bindGen() {
    const pg = $('.page[data-page=gen]');
    pg.addEventListener('click', async e => {
        const sb = e.target.closest('[data-seg] button:not([data-act])');
        if (sb) {
            const k = sb.closest('[data-seg]').dataset.seg, v = sb.dataset.v;
            if (k === 'engine') { S.engine = v; DB.kvSet('engine', v); }
            else if (k === 'mode') { D().mode = v; D().lastMode = v; saveDraft(); }
            else if (k === 'naiLock') { M().naiLock = v; saveDraft(); }
            else if (k === 'style') { D().style = v; saveDraft(); }
            else if (k === 'frame') { D().frame = v; saveDraft(); }
            else if (k === 'gsec') { S.gsec = v; sb.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === sb)); applySec(pg, v); pg.scrollTop = 0; return; }
            renderGen(); return;
        }
        const op = e.target.closest('[data-open]'); if (op) { openViewer(op.dataset.open); return; }
        const a = e.target.closest('[data-act]'); if (!a) return;
        const act = a.dataset.act, role = a.dataset.role;
        if (act === 'gen') generate();
        else if (act === 'cnt') { D().count = ((D().count || 1) % 4) + 1; saveDraft(); renderGen(); }
        else if (act === 'size') pickSize();
        else if (act === 'opts') openOpts();
        else if (act === 'theme') { S.opt.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; saveOpt(); applyTheme(); renderGen(); }
        else if (act === 'refpick') openRefLib(role === 'char2' ? 'char' : role, role);
        else if (act === 'refsave') saveRefToLib(M()[role].refId, role === 'char2' ? 'char' : role);
        else if (act === 'addChar2') { M().char2 = slot(); S.gsec = 'char2'; saveDraft(); renderGen(); }
        else if (act === 'delChar2') { if (!(await confirmBox('去掉第二个 char？', '去掉'))) return; M().char2 = null; if (M().naiLock === 'char2') M().naiLock = 'char'; S.gsec = 'char'; saveDraft(); renderGen(); }
        else if (act === 'dropRes') {
            const id = a.dataset.id;
            await DB.del('images', id); S.images = S.images.filter(x => x.id !== id);
            if (S.last?.recs) S.last.recs = S.last.recs.filter(x => x.id !== id);
            toast('这张不要了'); renderGen();
        }
        else if (act === 'cancel') { if (S.queue) S.queue.stop = true; S.ctl?.abort(); }
        else if (act === 'queue') openQueue();
        else if (act === 'compare') openCompare();
        else if (act === 'cmpView') showCompare(S.last?.recs || []);
        else if (act === 'hires') hires(a.dataset.id);
        else if (act === 'unref') { e.preventDefault(); M()[role].refId = null; saveDraft(); renderGen(); }
        else if (act === 'swap') { M().swap = !M().swap; saveDraft(); renderGen(); }
        else if (act === 'pull') {
            const src = role === 'char2' ? D().modes.char.char : D().modes[role][role];
            M()[role] = { ...JSON.parse(JSON.stringify(src)) }; saveDraft(); renderGen(); toast(`已带入单人 ${role} 的参考图和描述`);
        }
        else if (act === 'pickPreset') pickPreset();
        else if (act === 'hist') pickHist();
        else if (act === 'sceneHist') pickTextHist(['scene']);
        else if (act === 'promptHist') pickTextHist(['pos', 'neg']);
        else if (act === 'extra') openExtra();
        else if (act === 'apiSwitch') switchApi(S.engine);
        else if (act === 'savePreset') { const d = D(); if (!d.pos.trim() && !d.neg.trim()) return toast('提示词是空的'); editPreset({ engine: S.engine, pos: d.pos, neg: S.engine === 'nai' ? '' : d.neg, cat: '其他', name: '' }); }
        else if (act === 'clearPrompt') { if (await confirmBox(`清空 ${S.engine === 'nai' ? 'NAI 的画师串' : ENG[S.engine] + ' 的正面和负面提示词'}？（可以在「找回以前写的」里找回）`, '清空')) { thPush('pos', D().pos); thPush('neg', D().neg); D().pos = ''; D().neg = ''; D().presetNames = []; saveDraft(); renderGen(); } }
    });
    pg.addEventListener('focusin', e => { const t = e.target; if (['scene', 'pos', 'neg'].includes(t.dataset.f) && !t.dataset.role) { t._orig = t.value; t._last = t.value; } });
    pg.addEventListener('focusout', e => { const t = e.target; if (t._orig !== undefined && t._orig.trim() && t.value.trim() !== t._orig.trim()) thPush(t.dataset.f, t._orig, S.engine, D().mode); delete t._orig; delete t._last; });
    pg.addEventListener('input', e => {
        const t = e.target, f = t.dataset.f; if (!f) return;
        if (t._last !== undefined) { if (t._last.length - t.value.length >= 20) thPush(f, t._last, S.engine, D().mode); t._last = t.value; }
        const role = t.dataset.role;
        let v = t.type === 'checkbox' ? t.checked : t.type === 'range' ? +t.value : t.value;
        if (role) M()[role][f] = v;
        else if (f === 'pos' || f === 'neg') D()[f] = v;
        else M()[f] = v;
        if (t.type === 'range') t.parentNode.querySelector('em').textContent = (+v).toFixed(2);
        saveDraft();
        if (t.type === 'checkbox') renderGen();
    });
    pg.addEventListener('change', async e => {
        const t = e.target; if (!t.dataset.upload) return;
        const f = t.files && t.files[0]; if (!f) return;
        if (!f.type.startsWith('image/')) return toast('请选择图片文件');
        try {
            const blob = await shrinkImage(f);
            const id = uid();
            await DB.put('refs', { id, blob, time: Date.now() });
            M()[t.dataset.upload].refId = id; saveDraft(); renderGen(); toast('参考图已保存');
        } catch (er) { toast('参考图读取失败：' + er.message, 3500); }
    });
}

async function generate(override) {
    if (S.busy) { toast('上一张还在生成，别急'); return null; }   // 防重复提交
    const eng = override?.engine || S.engine;
    const d = override?.draft || S.draft[eng];
    const mode = d.mode, m = d.modes[mode];
    const blank = slot();
    const char = (mode === 'user' || mode === 'obj') ? blank : m.char, user = (mode === 'char' || mode === 'obj') ? blank : m.user;
    const char2 = mode === 'duo' && m.char2 ? m.char2 : null;
    const people = mode === 'obj' ? [] : mode === 'duo' ? [['char', char], ...(char2 ? [['char2', char2]] : []), ['user', user]] : [[mode, mode === 'char' ? char : user]];
    const hasText = people.some(([, p]) => p.desc.trim()) || (m.scene || '').trim() || d.pos.trim() || (mode === 'duo' && m.interaction.trim()) || (mode === 'obj' && (m.subject || '').trim());
    if (!hasText) { toast('至少写一点人物描述、场景或提示词'); return null; }
    const cfg = { ...S.cfg[eng], ...(override?.cfg || {}) };
    const low = override ? !!override.low : !!d.lowres;
    if (low) { if (eng === 'nai') { const r64 = v => Math.max(256, Math.round(v * 0.55 / 64) * 64); cfg.width = r64(+cfg.width); cfg.height = r64(+cfg.height); } else cfg.quality = 'low'; }
    if (!cfg.key) { S.last = { engine: eng, error: new GenError(`还没填 ${ENG[eng]} 的 ${eng === 'gpt' ? 'API Key' : 'Token'}`, '去「设置」页填好再来', false) }; if (S.tab === 'gen') renderGen(); return null; }

    if (!override) { pushHist(eng, d.pos, d.neg); thPush('scene', m.scene, eng, mode); thPush('pos', d.pos, eng, mode); }
    S.busy = true; S.gsec = 'res'; S.busyEngine = eng; S.ctl = new AbortController(); S.t0 = Date.now();
    S.last = null; S.retryMsg = '';
    if (S.opt.wake) keepAwake(true);
    if (S.opt.snd) keepAudioAlive(true);
    if (S.tab === 'gen') renderGen();
    const tick = setInterval(() => { const s = $('#gen-sec'); if (s) s.textContent = `${Math.round((Date.now() - S.t0) / 1000)}s · 点我取消`; }, 1000);
    try {
        const blobs = {};
        for (const [role, p] of people) if (p.refId) { const r = await DB.get('refs', p.refId); if (r) blobs[role] = r.blob; }
        const job = {
            mode, scene: m.scene || '', interaction: mode === 'duo' ? m.interaction : '', swap: !!m.swap,
            subject: mode === 'obj' ? (m.subject || '') : '', style: d.style || 'normal', frame: mode === 'obj' ? 'normal' : (d.frame || 'normal'),
            pos: d.pos, neg: eng === 'nai' ? '' : d.neg,
            char: { ...char, hasRef: !!blobs.char }, user: { ...user, hasRef: !!blobs.user },
            char2: char2 ? { ...char2, hasRef: !!blobs.char2 } : null,
        };
        let refsUsed = [];
        if (eng === 'gpt') {
            job.refBlobs = [];
            for (const [role, p] of people) if (p.lock && blobs[role]) { job.refBlobs.push(blobs[role]); refsUsed.push(role); }
        } else {
            const lockRoles = mode === 'obj' ? [] : mode === 'duo' ? (m.naiLock === 'none' ? [] : [m.naiLock]) : (people[0][1].lock ? [mode] : []);
            job.naiLock = lockRoles.filter(r => blobs[r]).map(r => ({ role: r, blob: blobs[r], strength: ({ char, char2, user }[r] || char).strength, fidelity: ({ char, char2, user }[r] || char).fidelity }));
            refsUsed = job.naiLock.map(x => x.role);
            if (mode === 'duo' && m.naiLock !== 'none' && (m.naiLock !== 'char2' || char2) && !blobs[m.naiLock]) throw new GenError(`选了锁 ${m.naiLock} 的脸，但还没传 ${m.naiLock} 的参考图`, '', false);
        }
        const need = Math.max(1, Math.min(4, +(override?.count || d.count || 1)));
        S.need = need; S.got = 0;
        S.last = { engine: eng, recs: [], fail: 0 };
        const saveOne = async out => {
            const { thumb, w, h } = await makeThumb(out.blob);
            const rec = {
                id: uid(), time: Date.now(), engine: eng, mode, model: out.model,
                pos: out.finalPos, neg: out.finalNeg, params: out.params, w, h, fav: false, low: low || undefined, label: override?.label || undefined,
                input: JSON.parse(JSON.stringify({ mode, pos: d.pos, neg: eng === 'nai' ? '' : d.neg, style: d.style || 'normal', frame: d.frame || 'normal', m, preset: (d.presetNames || [])[0] || '' })),   // 重新生成用
                refs: people.filter(([r, p]) => p.refId).map(([r, p]) => ({ role: r, refId: p.refId, used: refsUsed.includes(r) })),
                blob: out.blob, thumb,
            };
            await DB.put('images', rec);       // 自动保存原图
            S.images.push(stripBlob(rec));
            S.last.recs.push(stripBlob(rec)); S.got++;
            if (S.tab === 'gen') renderGen();
        };
        const one = async i => {
            const c = { ...cfg };
            if (eng === 'nai' && i > 0 && String(c.seed).trim() !== '') c.seed = ((+c.seed >>> 0) + i) >>> 0;   // 固定种子时每张 +1，不然几张一模一样
            const tries = S.opt.retry ? Math.max(0, Math.min(5, +S.opt.retryN || 0)) : 0;
            for (let k = 0; ; k++) {
                try { const out = await ENGINES[eng].gen(job, c, S.ctl.signal); S.retryMsg = ''; return out; }
                catch (e) {
                    // 取消、Key 错、余额不足、参数错这类重试也没用，直接报错
                    const canRetry = e instanceof GenError && e.retry && !/已取消|（402）/.test(e.message);
                    if (S.ctl.signal.aborted || !canRetry || k >= tries) {
                        // 重试还不行：换别的接口预设各试一次
                        if (S.ctl.signal.aborted || S.opt.apiFallback === false || /已取消/.test(e?.message || '')) throw e;
                        const others = apisOf(eng).filter(x => x.id !== cfg.apiId && x.key);
                        for (const a2 of others) {
                            const c2 = { ...c }; for (const kk of API_KEYS[eng]) if (a2[kk] !== undefined && a2[kk] !== '') c2[kk] = a2[kk];
                            S.retryMsg = `原接口失败，换「${a2.name}」再试`; if (S.tab === 'gen') renderGen();
                            try { const out = await ENGINES[eng].gen(job, c2, S.ctl.signal); S.retryMsg = ''; S.switchedTo = a2.name; return out; }
                            catch (e2) { if (S.ctl.signal.aborted) throw e2; }
                        }
                        throw e;
                    }
                    S.retryMsg = `${e.message}，${S.opt.retryWait} 秒后第 ${k + 1} 次重试`;
                    if (S.tab === 'gen') renderGen();
                    try { await sleep((+S.opt.retryWait || 0) * 1000, S.ctl.signal); } catch (x) { throw new GenError('已取消', '', true); }
                    S.retryMsg = `正在第 ${k + 1} 次重试`;
                    if (S.tab === 'gen') renderGen();
                }
            }
        };
        let lastErr = null;
        if (eng === 'gpt') {   // GPT 同时发
            const rs = await Promise.allSettled(Array.from({ length: need }, (_, i) => one(i).then(saveOne)));
            rs.forEach(r => { if (r.status === 'rejected') { S.last.fail++; lastErr = r.reason; } });
        } else {               // NAI 一张一张来（官方不让并发）
            for (let i = 0; i < need; i++) {
                if (S.ctl.signal.aborted) { S.last.fail += need - i; break; }
                try { await saveOne(await one(i)); } catch (e) { S.last.fail++; lastErr = e; if (e instanceof GenError && !e.retry) { S.last.fail += need - i - 1; break; } }
            }
        }
        if (!S.last.recs.length) throw lastErr || new GenError('生成失败', '', true);
        if (S.last.fail) S.last.failMsg = lastErr?.message || '';
        askPersist();
        if (!S.queue) toast(S.switchedTo ? `原接口不行，已用「${S.switchedTo}」生成并保存` : `已保存 ${S.last.recs.length} 张到 ${MODE[mode]} 相册`, S.switchedTo ? 4000 : undefined); S.switchedTo = '';
    } catch (e) {
        const err = e instanceof GenError ? e : new GenError('生成失败', e?.message || String(e), true);
        S.last = { engine: eng, error: err };
    } finally {
        clearInterval(tick);
        const aborted = S.ctl?.signal.aborted;
        S.busy = false; S.ctl = null; S.retryMsg = '';
        keepAwake(false);
        if (S.opt.snd && !aborted && !S.queue) {
            const ok = !!S.last?.recs?.length;
            if (ok || S.opt.sndFail) playSound(S.opt.sndKey, S.opt.vol, !ok);
        }
        if (!aborted && S.last && !S.queue) {
            const n = S.last.recs?.length || 0;
            notifyGen(n ? `出好了 ${n} 张` : '生成失败', n ? (S.last.fail ? `还有 ${S.last.fail} 张失败了` : '点开去看看') : (S.last.error?.message || '点开看看原因'));
        }
        S._doneSeq = (S._doneSeq || 0) + 1;
        if (!aborted) toParent({ type: 'done', ok: S.last?.recs?.length || 0, fail: S.last?.fail || 0, error: S.last?.error?.message || '' });
        setTimeout(() => keepAudioAlive(false), 2500);
        if (S.tab === 'gen') renderGen();
        else if (S.tab === 'album') renderAlbum();
    }
    return S.last;
}

/* =================================================================
   水印 / 写入参数 / 读参数 / 低清→大图 / 批量排队 / 对比模式
   ================================================================= */
async function watermark(blob) {
    const t = (S.opt.wmText || '').trim(); if (!t) return blob;
    const bmp = await createImageBitmap(blob); const W = bmp.width, H = bmp.height;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(bmp, 0, 0); bmp.close && bmp.close();
    const fs = Math.max(12, Math.round(Math.min(W, H) * (+S.opt.wmSize || 3) / 100));
    g.font = `600 ${fs}px -apple-system,"PingFang SC","HarmonyOS Sans SC","Noto Sans SC",sans-serif`;
    const pad = Math.round(fs * 0.9), tw = g.measureText(t).width, pos = +S.opt.wmPos || 0;
    const x = (pos === 1 || pos === 3) ? pad : pos === 4 ? (W - tw) / 2 : W - pad - tw;
    const y = (pos === 2 || pos === 3) ? pad + fs : pos === 4 ? H / 2 + fs / 3 : H - pad;
    g.globalAlpha = (+S.opt.wmAlpha || 60) / 100; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = fs * 0.25; g.shadowOffsetY = fs * 0.05; g.fillStyle = '#fff'; g.fillText(t, x, y);
    return await new Promise(r => c.toBlob(r, 'image/png'));
}
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u8 => { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const isPng = u8 => u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4E && u8[3] === 0x47;
function pngChunks(u8) {
    const out = [], dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); let p = 8;
    while (p + 8 <= u8.length) { const len = dv.getUint32(p), type = String.fromCharCode(u8[p + 4], u8[p + 5], u8[p + 6], u8[p + 7]); out.push({ type, start: p, len, data: u8.subarray(p + 8, p + 8 + len) }); p += 12 + len; if (type === 'IEND') break; }
    return out;
}
function itxtChunk(key, text) {
    const enc = new TextEncoder(), k = enc.encode(key), v = enc.encode(text), type = enc.encode('iTXt');
    const data = new Uint8Array(k.length + 5 + v.length); data.set(k, 0); data.set(v, k.length + 5);
    const out = new Uint8Array(12 + data.length), dv = new DataView(out.buffer);
    dv.setUint32(0, data.length); out.set(type, 4); out.set(data, 8);
    const ci = new Uint8Array(4 + data.length); ci.set(type, 0); ci.set(data, 4); dv.setUint32(8 + data.length, crc32(ci));
    return out;
}
async function inflate(u8) { const ds = new DecompressionStream('deflate'); const b = await new Response(new Blob([u8]).stream().pipeThrough(ds)).arrayBuffer(); return new Uint8Array(b); }
async function readPngText(u8) {
    const T = {}, dec = new TextDecoder(), lat = new TextDecoder('latin1');
    for (const c of pngChunks(u8)) {
        try {
            if (c.type === 'tEXt') { const z = c.data.indexOf(0); T[lat.decode(c.data.subarray(0, z))] = lat.decode(c.data.subarray(z + 1)); }
            else if (c.type === 'zTXt') { const z = c.data.indexOf(0); T[lat.decode(c.data.subarray(0, z))] = lat.decode(await inflate(c.data.subarray(z + 2))); }
            else if (c.type === 'iTXt') {
                const d = c.data, z = d.indexOf(0), key = lat.decode(d.subarray(0, z)), comp = d[z + 1];
                let p = z + 3; p = d.indexOf(0, p) + 1; p = d.indexOf(0, p) + 1;
                const body = d.subarray(p); T[key] = dec.decode(comp ? await inflate(body) : body);
            }
        } catch (e) { }
    }
    return T;
}
async function toPng(blob) {
    const head = new Uint8Array(await blob.slice(0, 8).arrayBuffer()); if (isPng(head)) return blob;
    const bmp = await createImageBitmap(blob); const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0); bmp.close && bmp.close();
    return await new Promise(r => c.toBlob(r, 'image/png'));
}
async function embedMeta(blob, rec) {
    const png = await toPng(blob); const u8 = new Uint8Array(await png.arrayBuffer()); if (!isPng(u8)) return blob;
    const cs = pngChunks(u8), iend = cs.find(c => c.type === 'IEND'); if (!iend) return blob;
    const have = new Set((await Promise.resolve(readPngText(u8)).then(T => Object.keys(T))));
    const P = rec.params || {}, w = rec.w, h = rec.h;
    const a1111 = `${rec.pos || ''}\nNegative prompt: ${rec.neg || ''}\n` + [P.steps && `Steps: ${P.steps}`, P.sampler && `Sampler: ${P.sampler}`, P.scale !== undefined && `CFG scale: ${P.scale}`, P.seed !== undefined && `Seed: ${P.seed}`, `Size: ${w}x${h}`, rec.model && `Model: ${rec.model}`, `Engine: ${rec.engine}`].filter(Boolean).join(', ');
    const comment = JSON.stringify({ prompt: rec.pos || '', uc: rec.neg || '', steps: P.steps, scale: P.scale, seed: P.seed, sampler: P.sampler, width: w, height: h, model: rec.model, source: 'Pictoria', pictoria: { engine: rec.engine, mode: rec.mode } });
    const add = [['parameters', a1111], ['Description', rec.pos || ''], ['Comment', comment], ['Software', 'Pictoria']].filter(([k]) => !have.has(k)).map(([k, v]) => itxtChunk(k, v));
    if (!add.length) return png;
    const at = (cs.find(c => c.type === 'IDAT') || iend).start;
    return new Blob([u8.subarray(0, at), ...add, u8.subarray(at)], { type: 'image/png' });
}
async function exportBlob(rec) {
    let b = rec.blob;
    try { if (S.opt.wm && (S.opt.wmText || '').trim()) b = await watermark(b); if (S.opt.meta !== false) b = await embedMeta(b, rec); }
    catch (e) { try { console.warn('[export]', e); } catch (x) { } }
    return b;
}
async function wmPreview() {
    if (!(S.opt.wmText || '').trim()) return toast('先写水印文字');
    const li = [...S.images].sort((a, b) => b.time - a.time)[0]; if (!li) return toast('相册里还没有图，先生一张');
    const r = await DB.get('images', li.id); if (!r) return;
    const u = URL.createObjectURL(await watermark(r.blob));
    openSheet('水印效果', `<img src="${u}" alt="" style="width:100%;border-radius:12px;display:block">`, () => { });
    setTimeout(() => URL.revokeObjectURL(u), 120000);
}
async function readMetaFile(f) {
    const u8 = new Uint8Array(await f.arrayBuffer());
    if (!isPng(u8)) return toast('只能读 PNG 里的参数；这张不是 PNG（多半被压缩或转过格式）', 4500);
    const T = await readPngText(u8);
    let pos = '', neg = ''; const info = [];
    if (T.Comment) { try { const j = JSON.parse(T.Comment); pos = j.prompt || ''; neg = j.uc || ''; info.push(['步数', j.steps], ['CFG', j.scale], ['种子', j.seed], ['采样器', j.sampler], ['尺寸', j.width ? `${j.width}×${j.height}` : ''], ['来源', j.source || T.Software || '']); } catch (e) { } }
    if (!pos && T.parameters) {
        const p = T.parameters, ni = p.indexOf('\nNegative prompt:'), li = p.lastIndexOf('\nSteps:');
        pos = (ni >= 0 ? p.slice(0, ni) : li >= 0 ? p.slice(0, li) : p).trim();
        if (ni >= 0) neg = p.slice(ni + 17, li > ni ? li : undefined).trim();
        if (li >= 0) info.push(['参数', p.slice(li + 1).trim()]);
    }
    if (!pos && T.Description) pos = T.Description;
    if (!pos && !neg) return toast('这张图里没有找到提示词', 3500);
    openSheet('图里的参数', `<div class="lbl">正面</div><div class="mbox">${esc(pos)}</div><div class="lbl">负面</div><div class="mbox">${esc(neg || '（无）')}</div>
      ${info.filter(x => x[1] !== undefined && x[1] !== '' && x[1] !== null).map(([k, v]) => `<div class="line"><span>${k}</span><span class="mval">${esc(String(v))}</span></div>`).join('')}
      <div class="grid2" style="margin-top:14px"><button class="rb" data-mfill="gpt" style="height:44px">填进 GPT</button><button class="rb dark" data-mfill="nai" style="height:44px">填进 NAI</button></div>
      <div class="pact" style="border-top:0"><button data-mcopy="p">复制正面</button><button data-mcopy="n">复制负面</button></div>`, sh => {
        sh.querySelector('.sh-b').addEventListener('click', async ev => {
            const fb = ev.target.closest('[data-mfill]');
            if (fb) { const e2 = fb.dataset.mfill, d = S.draft[e2]; thPush('pos', d.pos, e2, d.mode); thPush('neg', d.neg, e2, d.mode); d.pos = pos; d.neg = neg; d.presetNames = []; saveDraft(); S.engine = e2; DB.kvSet('engine', e2); closeSheet(); S.gsec = 'prompt'; go('gen'); toast('已填回提示词，原来的在「找回以前写的」里'); return; }
            const cb = ev.target.closest('[data-mcopy]'); if (cb) { try { await navigator.clipboard.writeText(cb.dataset.mcopy === 'p' ? pos : neg); toast('已复制'); } catch (e) { toast('复制失败，长按文字手动复制'); } }
        });
    });
}
// 低清预览 → 出大图：按低清图重画，构图不变（NAI 图生图 / GPT 编辑）
async function hires(id) {
    if (S.busy) return toast('上一张还在生成，别急');
    const rec = await DB.get('images', id); if (!rec) return toast('这张图已经不在了');
    const eng = rec.engine, cfg = { ...S.cfg[eng] };
    S.busy = true; S.gsec = 'res'; S.busyEngine = eng; S.ctl = new AbortController(); S.t0 = Date.now(); S.need = 1; S.got = 0; S.last = null; S.retryMsg = '出大图：按低清图重画';
    if (S.opt.wake) keepAwake(true);
    if (S.tab === 'gen') renderGen();
    const tick = setInterval(() => { const s = $('#gen-sec'); if (s) s.textContent = `${Math.round((Date.now() - S.t0) / 1000)}s · 点我取消`; }, 1000);
    try {
        let out;
        if (eng === 'nai') {
            if (rec.params?.seed !== undefined) cfg.seed = rec.params.seed;
            out = await naiEdit({ blob: rec.blob, w: +cfg.width, h: +cfg.height, text: String(rec.pos || '').split(' | ').join(', '), neg: rec.neg || '', strength: 0.5 }, cfg, S.ctl.signal);
        } else {
            out = await gptEdit({ blob: rec.blob, w: rec.w, h: rec.h, text: 'Re-render this exact image in high quality, sharper lines and finer details. Do not change the content.' }, { ...cfg, quality: (!cfg.quality || cfg.quality === 'low' || cfg.quality === 'auto') ? 'high' : cfg.quality }, S.ctl.signal);
        }
        const { thumb, w, h } = await makeThumb(out.blob);
        const n = { id: uid(), time: Date.now(), engine: eng, mode: rec.mode, model: out.model || rec.model, pos: rec.pos, neg: rec.neg, params: { ...(out.params || {}), from: rec.id, hires: true }, w, h, fav: false, input: rec.input, refs: rec.refs || [], charTag: rec.charTag, label: rec.label, blob: out.blob, thumb };
        await DB.put('images', n); S.images.push(stripBlob(n)); askPersist();
        S.last = { engine: eng, recs: [stripBlob(n)], fail: 0 };
        toast(`大图好了：${w}×${h}，已存进相册`);
    } catch (e) {
        S.last = { engine: eng, error: e instanceof GenError ? e : new GenError('出大图失败', e?.message || String(e), true) };
    } finally {
        clearInterval(tick); const ab = S.ctl?.signal.aborted;
        S.busy = false; S.ctl = null; S.retryMsg = ''; keepAwake(false);
        if (S.opt.snd && !ab) playSound(S.opt.sndKey, S.opt.vol, !S.last?.recs?.length);
        if (S.tab === 'gen') renderGen(); else if (S.tab === 'album') renderAlbum();
    }
}
async function runQueue(items, how, title, extra = {}) {
    const eng = S.engine, base = JSON.parse(JSON.stringify(S.draft[eng]));
    S.queue = { n: items.length, i: 0, title, stop: false, cur: '' };
    const all = []; let fail = 0, lastErr = null;
    S.gsec = 'res'; go('gen');
    for (let i = 0; i < items.length; i++) {
        if (S.queue.stop) break;
        S.queue.i = i; S.queue.cur = items[i].label;
        const d = JSON.parse(JSON.stringify(base)), m = d.modes[d.mode];
        if (items[i].line !== undefined) { if (how === 'replace') d.pos = items[i].line; else if (how === 'scene') m.scene = items[i].line; else d.pos = appendTxt(d.pos, items[i].line, eng); }
        if (items[i].pos !== undefined) d.pos = items[i].pos;
        const r = await generate({ engine: eng, draft: d, count: items[i].count || base.count || 1, cfg: items[i].cfg, label: items[i].label, low: !!base.lowres && !extra.noLow });
        if (r?.recs) all.push(...r.recs);
        if (r?.fail) fail += r.fail;
        if (r?.error) { fail++; lastErr = r.error; if (!r.error.retry && !/已取消/.test(r.error.message)) break; }
    }
    const stopped = S.queue.stop; S.queue = null;
    S.last = all.length ? { engine: eng, recs: all, fail, failMsg: lastErr?.message || '', cmp: !!extra.cmp } : { engine: eng, error: lastErr || new GenError(stopped ? '已取消' : '一张都没出来', '', true) };
    if (S.opt.snd && !stopped) playSound(S.opt.sndKey, S.opt.vol, !all.length);
    if (!stopped) notifyGen(all.length ? `${title}完成：${all.length} 张` : `${title}失败`, fail ? `有 ${fail} 张失败` : '点开去看看');
    if (S.tab === 'gen') renderGen();
    if (extra.cmp && all.length > 1 && !stopped) showCompare(all);
    else toast(stopped ? `已停止，出好了 ${all.length} 张` : all.length ? `${title}完成，出好 ${all.length} 张，已存进相册` : `${title}没出图：${lastErr?.message || '失败'}`, 3500);
}
function openQueue() {
    if (S.busy) return toast('上一张还在生成，别急');
    const d = D(), eng = S.engine;
    const qd = S.qDraft || (S.qDraft = { text: '', how: 'append' });
    openSheet('批量排队', `<div class="hint" style="margin-top:0">一行一组，按顺序一组一组生成，可以切去别的页面挂着。每组 ${d.count || 1} 张${d.lowres ? '、低清预览' : ''}（在「生成什么」里改）。人物、场景、尺寸用生图页现在的。</div>
      <div class="lbl">每组的内容</div><textarea class="ta" data-qt placeholder="${eng === 'gpt' ? '穿白衬衫，在咖啡馆\n穿西装，在雨夜街头\n穿睡衣，在卧室' : 'white shirt, cafe\nsuit, rainy street, night\npajamas, bedroom'}" style="min-height:150px">${esc(qd.text)}</textarea>
      <div class="lbl">这一行放在哪</div><div class="seg" data-qh>${[['append', '加在正面后面'], ['scene', '当作场景'], ['replace', '替换正面']].map(([k, t]) => `<button class="${qd.how === k ? 'on' : ''}" data-v="${k}">${t}</button>`).join('')}</div>
      <button class="gb" data-qgo style="width:100%;margin-top:18px">开始排队</button>`, sh => {
        const ta = sh.querySelector('[data-qt]');
        ta.addEventListener('input', () => { qd.text = ta.value; });
        sh.querySelector('.sh-b').addEventListener('click', ev => {
            const hb = ev.target.closest('[data-qh] button'); if (hb) { qd.how = hb.dataset.v; hb.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === hb)); return; }
            if (!ev.target.closest('[data-qgo]')) return;
            const lines = ta.value.split('\n').map(x => x.trim()).filter(Boolean);
            if (!lines.length) return toast('一行写一组');
            if (lines.length > 30) return toast('一次最多 30 组');
            closeSheet(); runQueue(lines.map(l => ({ label: l, line: l })), qd.how, '批量排队');
        });
    });
}
function openCompare() {
    if (S.busy) return toast('上一张还在生成，别急');
    const eng = S.engine, c = S.cfg[eng];
    const PARAMS = eng === 'nai' ? [['scale', 'CFG', '4, 5, 6, 7'], ['steps', '步数', '20, 28, 40'], ['sampler', '采样器', NAI_SAMPLERS.slice(0, 4).join(', ')], ['cfg_rescale', 'CFG 重缩放', '0, 0.2, 0.4']] : [['quality', '质量', 'low, medium, high']];
    const st = S.cmpDraft && S.cmpDraft.eng === eng ? S.cmpDraft : (S.cmpDraft = { eng, kind: 'word', word: '', alts: '', param: PARAMS[0][0], vals: PARAMS[0][2] });
    const seedTxt = eng === 'nai' ? `每张都用同一个种子${String(c.seed).trim() !== '' ? `（设置里的 ${esc(String(c.seed))}）` : '（随机挑一个）'}，只变你选的那一处，差别看得最清楚。` : 'GPT 没有种子，每张构图会不一样，只能看大概差别。';
    const body = () => `<div class="seg" data-ck>${[['word', '换一个词'], ['param', '换一个参数']].map(([k, t]) => `<button class="${st.kind === k ? 'on' : ''}" data-v="${k}">${t}</button>`).join('')}</div>
      ${st.kind === 'word' ? `<div class="lbl">要换掉的词（正面提示词里有的）</div><input class="inp" data-cw value="${esc(st.word)}" placeholder="${eng === 'gpt' ? '比如：白衬衫' : '比如：white shirt'}">
        <div class="lbl">换成（一行一个，最多 5 个）</div><textarea class="ta sm" data-ca placeholder="${eng === 'gpt' ? '黑色西装\n卫衣\n和服' : 'black suit\nhoodie\nkimono'}">${esc(st.alts)}</textarea>`
            : `<div class="lbl">换哪个参数</div><div class="seg" data-cp>${PARAMS.map(([k, t]) => `<button class="${st.param === k ? 'on' : ''}" data-v="${k}">${t}</button>`).join('')}</div>
        <div class="lbl">试这几个值（逗号隔开，最多 6 个）</div><input class="inp" data-cv value="${esc(st.vals)}">`}
      <div class="hint">${seedTxt}</div>
      <button class="gb" data-cgo style="width:100%;margin-top:16px">开始对比</button>`;
    openSheet('对比模式', `<div id="cmp-body">${body()}</div>`, sh => {
        const box = sh.querySelector('#cmp-body');
        const read = () => { const w = box.querySelector('[data-cw]'), a = box.querySelector('[data-ca]'), v = box.querySelector('[data-cv]'); if (w) st.word = w.value; if (a) st.alts = a.value; if (v) st.vals = v.value; };
        box.addEventListener('input', read);
        box.addEventListener('click', ev => {
            const kb = ev.target.closest('[data-ck] button'); if (kb) { read(); st.kind = kb.dataset.v; box.innerHTML = body(); return; }
            const pb = ev.target.closest('[data-cp] button'); if (pb) { read(); st.param = pb.dataset.v; st.vals = PARAMS.find(p => p[0] === st.param)[2]; box.innerHTML = body(); return; }
            if (!ev.target.closest('[data-cgo]')) return;
            read();
            const seed = eng === 'nai' ? (String(c.seed).trim() !== '' ? (+c.seed >>> 0) : Math.floor(Math.random() * 4294967295)) : undefined;
            const sc = seed === undefined ? {} : { seed };
            let items = [];
            if (st.kind === 'word') {
                const w = st.word.trim(), basePos = D().pos;
                if (!w) return toast('先写要换掉的词');
                if (!basePos.includes(w)) return toast('正面提示词里没找到「' + w + '」');
                const alts = st.alts.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 5);
                if (!alts.length) return toast('写至少一个要换成的词');
                items = [w, ...alts].map(a => ({ label: a, pos: basePos.split(w).join(a), cfg: { ...sc }, count: 1 }));
            } else {
                const vals = st.vals.split(/[,，\s]+/).map(x => x.trim()).filter(Boolean).slice(0, 6);
                if (vals.length < 2) return toast('至少写两个值');
                const name = PARAMS.find(p => p[0] === st.param)[1];
                items = vals.map(v => ({ label: `${name} ${v}`, cfg: { ...sc, [st.param]: (st.param === 'sampler' || st.param === 'quality') ? v : +v }, count: 1 }));
            }
            closeSheet(); runQueue(items, 'append', '对比', { cmp: true, noLow: true });
        });
    });
}
function showCompare(recs) {
    if (!recs.length) return;
    openSheet('并排对比', `<div class="cmpg">${recs.map(r => `<figure data-cmo="${r.id}"><img src="${thumbURL(r)}" alt=""><figcaption>${esc(r.label || '')}</figcaption></figure>`).join('')}</div><div class="hint">点一张看大图。都已存进相册。</div>`, sh => {
        sh.querySelector('.sh-b').addEventListener('click', ev => { const f = ev.target.closest('[data-cmo]'); if (f) { closeSheet(); openViewer(f.dataset.cmo); } });
    });
}

/* =================================================================
   预设页
   ================================================================= */
function presetsOf(eng) { return S.presets.filter(p => p.engine === eng).sort((a, b) => (b.fav - a.fav) || (b.updated - a.updated)); }

function renderPreset() {
    const pg = $('.page[data-page=preset]');
    const eng = S.pEngine;
    let list = presetsOf(eng);
    if (S.pCat === '收藏') list = list.filter(p => p.fav);
    else if (S.pCat !== '全部') list = list.filter(p => p.cat === S.pCat);
    const sel = S.pSel;
    pg.innerHTML = `
      <div class="hd"><div><h1>${eng === 'nai' ? '画师串' : '生图预设'}</h1><div class="hd-sub">${ENG[eng]} ${eng === 'nai' ? '画师串' : '预设'} ${presetsOf(eng).length} 个</div></div>
        <div class="row"><button class="rb" data-act="multi">${sel ? '完成' : '组合'}</button><button class="rb dark" data-act="new">新建</button></div></div>
      <div class="seg eng" data-seg="pEngine">${['gpt', 'nai'].map(k => `<button class="${eng === k ? 'on' : ''}" data-v="${k}">${ENG[k]}</button>`).join('')}</div>
      <div class="chips">${['全部', '收藏', ...S.cats[eng]].map(c => `<button class="chip ${S.pCat === c ? 'on' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}<button class="chip" data-act="cats">管理分类</button></div>
      ${list.length ? list.map(p => `
        <div class="card pcard" data-pid="${p.id}">
          <div class="pt">${sel ? `<span class="ck ${sel.has(p.id) ? 'on' : ''}" data-act="sel">✓</span>` : ''}<b>${esc(p.name || '未命名')}</b><span class="tag">${esc(p.cat)}</span><button class="star ${p.fav ? 'on' : ''}" data-act="fav">${p.fav ? '★' : '☆'}</button></div>
          ${p.pos ? `<div class="ptxt">${eng === 'nai' ? '' : '<i>正</i>'}${esc(p.pos)}</div>` : ''}
          ${p.neg && eng !== 'nai' ? `<div class="ptxt neg"><i>负</i>${esc(p.neg)}</div>` : ''}
          ${sel ? '' : `<div class="pact"><button class="pri" data-act="use">调用</button><button data-act="edit">编辑</button><button data-act="dup">复制</button><button class="dng" data-act="del">删除</button></div>`}
        </div>`).join('') : `<div class="empty">${S.pCat === '全部' ? `还没有 ${ENG[eng]} 预设<br>点右上角「新建」，或在生图页把提示词「存为预设」` : '这个分类下还没有预设'}</div>`}
      ${sel ? `<div id="selbar"><button class="gb" data-act="useSel">调用所选 ${sel.size} 个（按勾选顺序追加）</button></div>` : ''}`;
}

function bindPreset() {
    const pg = $('.page[data-page=preset]');
    pg.addEventListener('click', async e => {
        const sb = e.target.closest('[data-seg] button');
        if (sb) { S.pEngine = sb.dataset.v; S.pCat = '全部'; S.pSel = null; renderPreset(); return; }
        const c = e.target.closest('[data-cat]'); if (c) { S.pCat = c.dataset.cat; renderPreset(); return; }
        const a = e.target.closest('[data-act]');
        const card = e.target.closest('[data-pid]');
        const p = card && S.presets.find(x => x.id === card.dataset.pid);
        if (!a) { if (S.pSel && p) toggleSel(p.id); return; }
        const act = a.dataset.act;
        if (act === 'new') editPreset({ engine: S.pEngine, cat: DEFAULT_CATS.includes(S.pCat) || S.cats[S.pEngine].includes(S.pCat) ? S.pCat : '其他' });
        else if (act === 'multi') { S.pSel = S.pSel ? null : new Set(); renderPreset(); }
        else if (act === 'cats') manageCats(S.pEngine);
        else if (act === 'sel') toggleSel(p.id);
        else if (act === 'useSel') { const ids = [...S.pSel]; if (!ids.length) return toast('先勾选要组合的预设'); applyPresets(ids.map(id => S.presets.find(x => x.id === id)).filter(Boolean)); S.pSel = null; }
        else if (!p) return;
        else if (act === 'fav') { p.fav = !p.fav; await DB.put('presets', p); renderPreset(); }
        else if (act === 'use') applyPresets([p]);
        else if (act === 'edit') editPreset(p);
        else if (act === 'dup') { const n = { ...p, id: uid(), name: (p.name || '未命名') + ' 副本', fav: false, created: Date.now(), updated: Date.now() }; await DB.put('presets', n); S.presets.push(n); toast('已复制'); renderPreset(); }
        else if (act === 'del') { if (await confirmBox(`删除预设「${p.name || '未命名'}」？`, '删除')) { await DB.del('presets', p.id); S.presets = S.presets.filter(x => x.id !== p.id); toast('已删除'); renderPreset(); } }
    });
}
function toggleSel(id) { const s = S.pSel; s.has(id) ? s.delete(id) : s.add(id); renderPreset(); }

// 调用：只往对应引擎的提示词后面追加，不覆盖已有内容
function appendTxt(old, add, eng) {
    add = (add || '').trim(); if (!add) return old;
    old = old || '';
    if (old.includes(add)) return old;
    const sep = eng === 'nai' ? ', ' : '\n';
    return old.trim() ? old.replace(/[\s,]+$/, '') + sep + add : add;
}
function applyPresets(list) {
    const eng = list[0].engine;
    const d = S.draft[eng];
    for (const p of list) { d.pos = appendTxt(d.pos, p.pos, eng); if (eng !== 'nai') d.neg = appendTxt(d.neg, p.neg, eng); }
    d.presetNames = [...new Set([...(d.presetNames || []), ...list.map(p => (p.name || '').trim()).filter(Boolean)])].slice(-6);
    saveDraft();
    S.engine = eng; DB.kvSet('engine', eng);
    go('gen');
    toast(`已追加 ${list.length} 个预设到 ${ENG[eng]} 提示词`);
}

function editPreset(p) {
    const isNew = !p.id;
    const eng = p.engine;
    const cats = S.cats[eng];
    openSheet(isNew ? (eng === 'nai' ? '新建画师串' : `新建 ${ENG[eng]} 预设`) : (eng === 'nai' ? '编辑画师串' : '编辑预设'), `
      <div class="lbl">名称</div><input class="inp" id="pe-name" value="${esc(p.name || '')}" placeholder="${eng === 'nai' ? '比如：厚涂光影' : '比如：银发红瞳'}">
      <div class="lbl">分类</div><select class="sel" id="pe-cat">${cats.map(c => `<option ${c === p.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
      ${eng === 'nai' ? `<div class="lbl">画师串</div><textarea class="ta" id="pe-pos" placeholder="比如：artist:ningen_mame, 1.2::artist:ciloranko::, artist:wlop">${esc(p.pos || '')}</textarea>
      <div class="hint">点「调用」会加到 NAI 提示词后面。</div>` : `<div class="lbl">正面提示词</div><textarea class="ta" id="pe-pos" placeholder="自然语言">${esc(p.pos || '')}</textarea>
      <div class="lbl">负面提示词</div><textarea class="ta sm" id="pe-neg">${esc(p.neg || '')}</textarea>
      <div class="hint">这是 ${ENG[eng]} 专用预设，只会出现在 ${ENG[eng]} 里。</div>`}
      <button class="rb dark" id="pe-ok" style="width:100%;height:46px;margin-top:16px">保存</button>`, sh => {
        sh.querySelector('#pe-ok').onclick = async () => {
            const name = sh.querySelector('#pe-name').value.trim(), pos = sh.querySelector('#pe-pos').value.trim(), neg = eng === 'nai' ? '' : sh.querySelector('#pe-neg').value.trim();
            if (!pos && !neg) return toast(eng === 'nai' ? '画师串是空的' : '正面和负面至少填一个');
            const rec = { id: p.id || uid(), engine: eng, name: name || '未命名', cat: sh.querySelector('#pe-cat').value, pos, neg, fav: !!p.fav, created: p.created || Date.now(), updated: Date.now() };
            try { await DB.put('presets', rec); } catch (e) { return toast('保存失败：' + e.message); }
            S.presets = S.presets.filter(x => x.id !== rec.id).concat(rec);
            closeSheet(); toast(isNew ? '预设已保存' : '已更新');
            if (S.tab === 'preset') renderPreset();
        };
    });
}

function manageCats(eng) {
    const draw = () => S.cats[eng].map((c, i) => `<div class="opt"><div class="ot"><b>${esc(c)}</b><small>${S.presets.filter(p => p.engine === eng && p.cat === c).length} 个预设</small></div>${c === '其他' ? '' : `<button class="lnk" style="color:#c24a3f" data-del="${i}">删除</button>`}</div>`).join('');
    openSheet(`${ENG[eng]} 预设分类`, `<div class="row" style="margin-bottom:12px"><input class="inp" id="cat-new" placeholder="新分类名"><button class="rb dark" id="cat-add" style="height:40px;padding:0 16px">添加</button></div><div id="cat-list">${draw()}</div><div class="hint">删除分类不会删预设，里面的预设会移到「其他」。</div>`, sh => {
        sh.querySelector('#cat-add').onclick = () => {
            const v = sh.querySelector('#cat-new').value.trim();
            if (!v) return; if (S.cats[eng].includes(v)) return toast('已经有这个分类');
            S.cats[eng].splice(S.cats[eng].length - 1, 0, v); saveCats(); sh.querySelector('#cat-new').value = ''; sh.querySelector('#cat-list').innerHTML = draw(); renderPreset();
        };
        sh.querySelector('#cat-list').onclick = async e => {
            const b = e.target.closest('[data-del]'); if (!b) return;
            const c = S.cats[eng][+b.dataset.del];
            for (const p of S.presets.filter(p => p.engine === eng && p.cat === c)) { p.cat = '其他'; await DB.put('presets', p); }
            S.cats[eng] = S.cats[eng].filter(x => x !== c); saveCats();
            if (S.pCat === c) S.pCat = '全部';
            sh.querySelector('#cat-list').innerHTML = draw(); renderPreset();
        };
    });
}

// 生图页「从预设添加」
function pickPreset() {
    const eng = S.engine;
    const list = presetsOf(eng);
    if (!list.length) return toast(eng === 'nai' ? '还没有画师串，去「生图预设」切到 NAI 新建' : `还没有 ${ENG[eng]} 预设，去「生图预设」新建`);
    openSheet(eng === 'nai' ? '添加画师串' : `添加 ${ENG[eng]} 预设`, list.map(p => `<div class="opt" data-pp="${p.id}"><div class="ot"><b>${p.fav ? '★ ' : ''}${esc(p.name)} <span class="tag">${esc(p.cat)}</span></b><small>${esc(p.pos || '')}${p.neg && eng !== 'nai' ? ' ｜负：' + esc(p.neg) : ''}</small></div><button class="rb dark">追加</button></div>`).join('') + '<div class="hint">追加到当前提示词后面，不会覆盖已有内容。</div>', sh => {
        sh.querySelector('.sh-b').onclick = e => {
            const o = e.target.closest('[data-pp]'); if (!o) return;
            const p = S.presets.find(x => x.id === o.dataset.pp);
            const d = S.draft[eng]; d.pos = appendTxt(d.pos, p.pos, eng); if (eng !== 'nai') d.neg = appendTxt(d.neg, p.neg, eng); saveDraft();
            toast(`已追加「${p.name}」`); renderGen();
            o.querySelector('button').textContent = '已追加';
        };
    });
}

/* =================================================================
   相册页
   ================================================================= */
// 按角色分：char / 双人 自动认名字，user 照片和没名字的可以手动「归到」某个 char
const charOf = i => String((i.charTag !== undefined && i.charTag !== null) ? i.charTag : (((i.mode === 'char' || i.mode === 'duo') ? (i.input?.m?.char?.name || '') : i.mode === 'user' ? (i.input?.m?.user?.name || '') : '') || i.input?.preset || '')).trim();
const charNames = () => { const c = {}; S.images.forEach(i => { const n = charOf(i); if (n) c[n] = (c[n] || 0) + 1; }); return Object.keys(c).sort((a, b) => c[b] - c[a]); };
function pickChar(title, cur) {
    return new Promise(res => {
        let done = false; const fin = v => { if (done) return; done = true; res(v); closeSheet(); };
        const names = charNames();
        openSheet(title, `${names.map(n => `<div class="opt" data-cn="${esc(n)}"><div class="ot"><b>${esc(n)}</b></div>${n === cur ? '<span class="tag dark">✓</span>' : ''}</div>`).join('')}
          <input class="inp" data-cnew placeholder="新的 char 名字" style="margin-top:12px"><div class="grid2" style="margin-top:12px"><button class="rb" data-cclr style="height:44px">不归任何人</button><button class="rb dark" data-cok style="height:44px">用新名字</button></div>`, sh => {
            sh.querySelector('[data-x]').onclick = () => fin(null); $('#sheet-mask').onclick = () => fin(null);
            sh.querySelector('.sh-b').addEventListener('click', e => {
                const o = e.target.closest('[data-cn]'); if (o) return fin(o.dataset.cn);
                if (e.target.closest('[data-cclr]')) return fin('');
                if (e.target.closest('[data-cok]')) { const v = sh.querySelector('[data-cnew]').value.trim(); if (!v) return toast('先写名字'); return fin(v); }
            });
        });
    });
}
async function setCharTag(ids, name) {
    for (const id of ids) {
        const r = await DB.get('images', id); if (!r) continue;
        r.charTag = name; await DB.put('images', r);
        const li = S.images.find(x => x.id === id); if (li) li.charTag = name;
    }
}
// 相册按日期分组：每天一个小标题
function dayKey(t) { const d = new Date(t); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }
function dayHead(i, prev) {
    if (prev && dayKey(prev.time) === dayKey(i.time)) return '';
    const d = new Date(i.time), t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const diff = Math.round((t0 - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
    const wk = '日一二三四五六'[d.getDay()];
    const lab = diff === 0 ? '今天' : diff === 1 ? '昨天' : `${d.getFullYear() !== t0.getFullYear() ? d.getFullYear() + '年' : ''}${d.getMonth() + 1}月${d.getDate()}日 · 周${wk}`;
    return `<div class="adate">${lab}</div>`;
}
function renderAlbum() {
    const pg = $('.page[data-page=album]');
    const names = charNames(); if (S.aChar && !names.includes(S.aChar)) S.aChar = '';
    const q = (S.aQ || '').trim().toLowerCase();
    const hay = i => [i.pos, i.neg, i.input?.m?.scene, i.input?.m?.interaction, i.input?.m?.subject, i.input?.m?.char?.name, i.input?.m?.char?.desc, i.input?.m?.user?.name, i.input?.m?.user?.desc, i.input?.pos, charOf(i)].filter(Boolean).join(' ').toLowerCase();
    let base = S.aChar ? S.images.filter(i => charOf(i) === S.aChar) : S.images;
    if (q) base = base.filter(i => hay(i).includes(q));
    const d0 = new Date(); d0.setHours(0, 0, 0, 0); const today = S.images.filter(i => i.time >= d0.getTime()).length;
    const count = k => base.filter(i => i.mode === k).length;
    let list = base.filter(i => i.mode === S.aMode);
    if (S.aSrc === 'gpt' || S.aSrc === 'nai') list = list.filter(i => i.engine === S.aSrc);
    if (S.aSrc === 'fav') list = list.filter(i => i.fav);
    list.sort((a, b) => b.time - a.time);
    pg.innerHTML = `
      <div class="hd"><div><h1>我的相册</h1><div class="hd-sub">共 ${S.images.length} 张 · 今天 ${today} 张</div></div>${list.length || S.aSel ? `<div class="row">${S.aSel ? `<button class="rb" data-aact="all">${list.every(i => S.aSel.has(i.id)) ? '全不选' : '全选'}</button>` : ''}<button class="rb ${S.aSel ? 'dark' : ''}" data-aact="multi">${S.aSel ? '完成' : '多选'}</button></div>` : ''}</div>
      <div class="seg" data-seg="aMode">${['char', 'user', 'duo', 'obj'].map(k => `<button class="${S.aMode === k ? 'on' : ''}" data-v="${k}">${k === 'duo' ? '双人' : MODE[k]} ${count(k)}</button>`).join('')}</div>
      <div class="chips">${[['all', '全部'], ['gpt', 'gpt'], ['nai', 'nai'], ['fav', '收藏']].map(([k, n]) => `<button class="chip ${S.aSrc === k ? 'on' : ''}" data-src="${k}">${n}</button>`).join('')}<button class="chip asearch ${q ? 'on' : ''}" data-asearch aria-label="搜索">${q ? esc(S.aQ.slice(0, 6)) + ' ✕' : '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="9" cy="9" r="5.5"/><path d="M13.2 13.2L17 17"/></svg>'}</button></div>
      ${names.length ? `<div class="chips afold"><button class="chip ${!S.aChar ? 'on' : ''}" data-ch="">全部角色</button>${names.map(n => `<button class="chip ${S.aChar === n ? 'on' : ''}" data-ch="${esc(n)}">${esc(n)} <small>${S.images.filter(i => charOf(i) === n).length}</small></button>`).join('')}</div>` : ''}
      ${list.length ? `<div class="agrid ${S.aSel ? 'picking' : ''}">${list.map((i, n) => dayHead(i, list[n - 1]) + `<div class="ait ${S.aSel?.has(i.id) ? 'picked' : ''}" data-open="${i.id}"><img src="${thumbURL(i)}" alt=""><span class="bd">${ENG[i.engine]}</span>${i.fav ? '<span class="fv">★</span>' : ''}${S.aSel ? `<span class="ck ${S.aSel.has(i.id) ? 'on' : ''}">✓</span>` : ''}</div>`).join('')}</div>` : '<div class="empty">这里还没有图片<br>生成的图会自动按 char / user / 双人 分好</div>'}
      ${S.aSel ? `<div id="selbar" class="two"><button class="gb" data-aact="dl">下载 ${S.aSel.size} 张</button><button class="gb ghost tagb" data-aact="tag">归到</button><button class="gb ghost" data-aact="del">删除</button></div>` : ''}`;
    S.aList = list;
}
function bindAlbum() {
    const pg = $('.page[data-page=album]');
    pg.addEventListener('click', e => {
        const sb = e.target.closest('[data-seg] button'); if (sb) { S.aMode = sb.dataset.v; if (S.aSel) S.aSel.clear(); renderAlbum(); return; }
        const c = e.target.closest('[data-src]'); if (c) { S.aSrc = c.dataset.src; renderAlbum(); return; }
        const fo = e.target.closest('.afold [data-ch]'); if (fo) { S.aChar = fo.dataset.ch; if (S.aSel) S.aSel.clear(); renderAlbum(); return; }
        if (e.target.closest('[data-asearch]')) {
            if (S.aQ) { S.aQ = ''; renderAlbum(); return; }
            openSheet('搜提示词找图', `<input class="inp" data-aq placeholder="比如：拍贴机、生日、西装" value=""><div class="grid2" style="margin-top:12px"><button class="rb" data-x2 style="height:44px">取消</button><button class="rb dark" data-aqok style="height:44px">搜索</button></div>`, sh => {
                const inp = sh.querySelector('[data-aq]'); setTimeout(() => inp.focus(), 300);
                const go = () => { S.aQ = inp.value.trim(); closeSheet(); renderAlbum(); if (S.aQ && !(S.aList || []).length) toast('没搜到，换个词试试'); };
                inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') go(); });
                sh.querySelector('.sh-b').addEventListener('click', ev => { if (ev.target.closest('[data-aqok]')) go(); if (ev.target.closest('[data-x2]')) closeSheet(); });
            });
            return;
        }
        if (e.target.closest('[data-chpick]')) {
            const names = charNames();
            openSheet('只看哪个 char', [['', '全部角色'], ...names.map(n => [n, n])].map(([v, t]) => `<div class="opt" data-ch="${esc(v)}"><div class="ot"><b>${esc(t)}</b></div>${(S.aChar || '') === v ? '<span class="tag dark">✓</span>' : ''}</div>`).join(''), sh => {
                sh.querySelector('.sh-b').addEventListener('click', ev => { const o = ev.target.closest('[data-ch]'); if (!o) return; S.aChar = o.dataset.ch; if (S.aSel) S.aSel.clear(); closeSheet(); renderAlbum(); });
            });
            return;
        }
        const aa = e.target.closest('[data-aact]'); if (aa) { albumAct(aa.dataset.aact); return; }
        const o = e.target.closest('[data-open]'); if (!o) return;
        if (S.aSel) {
            const id = o.dataset.open, on = !S.aSel.has(id); on ? S.aSel.add(id) : S.aSel.delete(id);
            o.classList.toggle('picked', on); const ck = o.querySelector('.ck'); if (ck) ck.classList.toggle('on', on);
            const db = pg.querySelector('[data-aact=dl]'); if (db) db.textContent = `下载 ${S.aSel.size} 张`;
            const ab = pg.querySelector('[data-aact=all]'); if (ab) ab.textContent = (S.aList || []).every(i => S.aSel.has(i.id)) ? '全不选' : '全选';
            return;
        }
        openViewer(o.dataset.open);
    });
}

const extOf = b => ((b?.type || 'image/png').split('/')[1] || 'png').replace('jpeg', 'jpg');
const stamp = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`; };
async function albumAct(a) {
    if (a === 'multi') { S.aSel = S.aSel ? null : new Set(); renderAlbum(); return; }
    if (a === 'all') { const all = (S.aList || []).every(i => S.aSel.has(i.id)); (S.aList || []).forEach(i => all ? S.aSel.delete(i.id) : S.aSel.add(i.id)); renderAlbum(); return; }
    const ids = [...(S.aSel || [])];
    if (!ids.length) return toast('先点图片选中');
    if (a === 'dl') {
        toast(`正在打包 ${ids.length} 张…`, 6000);
        try {
            const files = [];
            for (const id of ids) { const r = await DB.get('images', id); if (r) { const b = await exportBlob(r); files.push({ name: `${r.engine}_${r.mode}_${stamp(r.time)}_${r.id.slice(-4)}.${extOf(b)}`, data: b }); } }
            if (files.length === 1) saveBlob(files[0].data, files[0].name);
            else saveBlob(await makeZip(files), `Pictoria_${files.length}张_${stamp(Date.now())}.zip`);
            toast(files.length === 1 ? '已开始下载' : `已打包 ${files.length} 张，开始下载`);
        } catch (e) { toast('打包失败：' + e.message, 4000); }
    } else if (a === 'tag') {
        const n = await pickChar(`把 ${ids.length} 张归到哪个 char`, S.aChar); if (n === null) return;
        await setCharTag(ids, n); S.aSel = new Set(); toast(n ? `已归到「${n}」` : '已取消归类'); renderAlbum();
    } else if (a === 'del') {
        if (!(await confirmBox(`删除选中的 ${ids.length} 张？删除后找不回来。`, '删除'))) return;
        for (const id of ids) { await DB.del('images', id); if (urlCache.has('t' + id)) { URL.revokeObjectURL(urlCache.get('t' + id)); urlCache.delete('t' + id); } }
        S.images = S.images.filter(x => !S.aSel.has(x.id));
        if (S.last?.recs) S.last.recs = S.last.recs.filter(x => !S.aSel.has(x.id));
        S.aSel = new Set(); toast(`已删除 ${ids.length} 张`); renderAlbum();
    }
}

let viewerURL = null;
async function openViewer(id) {
    const rec = await DB.get('images', id);
    if (!rec) return toast('这张图已经不在了');
    const v = $('#viewer');
    if (viewerURL) URL.revokeObjectURL(viewerURL);
    viewerURL = URL.createObjectURL(rec.blob);
    const inp = rec.input || {}, m = inp.m || {};
    const desc = r => m[r] ? `${m[r].name ? m[r].name + '：' : ''}${m[r].desc || '（无描述）'}` : '';
    const ppl = rec.mode === 'obj' ? (m.subject || '') : rec.mode === 'duo' ? `char  ${desc('char')}${m.char2 ? `\nchar2  ${desc('char2')}` : ''}\nuser  ${desc('user')}${m.interaction ? '\n互动 ' + m.interaction : ''}` : desc(rec.mode);
    v.innerHTML = `
      <div class="vw-h"><button class="xbtn" data-vx>✕</button><b style="font-size:15px">${MODE[rec.mode]} · ${ENG[rec.engine]}</b><span style="width:34px"></span></div>
      <div class="vw-b">
        <img class="vw-img" src="${viewerURL}" alt="">
        <div class="meta">
          <div class="mr"><span>时间</span><div>${fmtTime(rec.time)}</div></div>
          <div class="mr"><span>来源</span><div>${ENG[rec.engine]} · ${MODE[rec.mode]} 相册</div></div>
          ${(inp.style === 'chibi' || inp.frame === 'body') ? `<div class="mr"><span>画风</span><div>${[inp.style === 'chibi' ? 'Q版' : '', inp.frame === 'body' && rec.mode !== 'obj' ? '不露脸' : ''].filter(Boolean).join('，')}</div></div>` : ''}
          <div class="mr"><span>模型</span><div>${esc(rec.model)}</div></div>
          <div class="mr"><span>尺寸</span><div>${rec.w} × ${rec.h}</div></div>
          <div class="mr"><span>${rec.mode === 'obj' ? '内容' : '人物'}</span><div>${esc(ppl)}</div></div>
          ${rec.mode !== 'obj' ? `<div class="mr"><span>角色</span><div>${esc(charOf(rec) || '（没归）')}　<button data-va="ctag" style="color:var(--ink);font-weight:600">改</button></div></div>` : ''}
          ${m.scene ? `<div class="mr"><span>场景</span><div>${esc(m.scene)}</div></div>` : ''}
          <div class="mr"><span>正面</span><div>${esc(rec.pos)}</div></div>
          <div class="mr"><span>负面</span><div>${esc(rec.neg || '（无）')}</div></div>
          <div class="mr"><span>参考图</span><div class="refs">${(rec.refs || []).length ? rec.refs.map(r => `<div style="text-align:center;font-size:11px;color:#8a8a8f"><img data-refimg="${r.refId}" alt=""><br>${r.role}${r.used ? ' · 锁脸' : ''}</div>`).join('') : '无'}</div></div>
          <details><summary style="color:#8a8a8f">生成参数</summary><pre>${esc(JSON.stringify(rec.params, null, 2))}</pre></details>
          <div class="pact" style="margin-top:12px">${m.scene ? '<button data-vc="scene">复制场景</button>' : ''}<button data-vc="pos">复制正面</button><button data-vc="neg">复制负面</button></div>
        </div>
      </div>
      <div class="vw-f">
        <button data-va="dl"><i>↓</i><span>下载</span></button>
        <button data-va="fav" class="${rec.fav ? 'on' : ''}"><i>${rec.fav ? '★' : '☆'}</i><span>${rec.fav ? '已收藏' : '收藏'}</span></button>
        ${rec.low ? '<button data-va="hires"><i>⤢</i><span>出大图</span></button>' : '<button data-va="regen"><i>↻</i><span>重新生成</span></button>'}
        <button data-va="edit"><i>✎</i><span>改图</span></button>
        <button data-va="pl"><i><svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3.5" y="2.5" width="13" height="15" rx="1.5"/><rect x="6" y="5" width="8" height="7.5" rx=".5"/></svg></i><span>拍立得</span></button>
        <button data-va="del" class="dng"><i>✕</i><span>删除</span></button>
      </div>`;
    v.hidden = false;
    v.querySelectorAll('[data-refimg]').forEach(async im => { im.src = await refURL(im.dataset.refimg) || ''; });
    v.onclick = async e => {
        if (e.target.closest('[data-vx]')) { closeViewer(); return; }
        const c = e.target.closest('[data-vc]');
        if (c) { const txt = c.dataset.vc === 'scene' ? (m.scene || '') : (rec[c.dataset.vc] || ''); try { await navigator.clipboard.writeText(txt); toast('已复制'); } catch (er) { toast('复制失败，长按文字手动复制'); } return; }
        const b = e.target.closest('[data-va]'); if (!b) return;
        const a = b.dataset.va;
        if (a === 'hires') { closeViewer(); go('gen'); hires(rec.id); return; }
        if (a === 'ctag') { const n = await pickChar('这张归到哪个 char', charOf(rec)); if (n === null) return; await setCharTag([rec.id], n); toast(n ? `已归到「${n}」` : '已取消归类'); openViewer(rec.id); if (S.tab === 'album') renderAlbum(); return; }
        if (a === 'dl') {
            const xb = await exportBlob(rec), ext = (xb.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
            const d = new Date(rec.time), p = n => String(n).padStart(2, '0');
            saveBlob(xb, `${rec.engine}_${rec.mode}_${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.${ext}`); toast(IN_ST ? '已交给酒馆保存' : (S.opt.wm && (S.opt.wmText || '').trim() ? '已开始下载（带水印）' : '已开始下载原图'));
        } else if (a === 'fav') {
            rec.fav = !rec.fav; await DB.put('images', rec);
            const li = S.images.find(x => x.id === rec.id); if (li) li.fav = rec.fav;
            b.classList.toggle('on', rec.fav); b.innerHTML = `<i>${rec.fav ? '★' : '☆'}</i><span>${rec.fav ? '已收藏' : '收藏'}</span>`;
            if (S.tab === 'album') renderAlbum();
        } else if (a === 'pl') {
            openPlMaker(rec, {
                toast, saveBlob,
                toAlbum: async blob => {
                    const { thumb, w, h } = await makeThumb(blob);
                    const nr = { id: uid(), time: Date.now(), engine: rec.engine, mode: rec.mode, model: '拍立得', pos: rec.pos, neg: rec.neg, params: { polaroid: true, from: rec.id }, w, h, fav: false, input: rec.input, refs: rec.refs, charTag: rec.charTag, blob, thumb };
                    await DB.put('images', nr); S.images.push(stripBlob(nr)); if (S.tab === 'album') renderAlbum();
                },
            });
        } else if (a === 'edit') {
            openRetouch(rec);
        } else if (a === 'regen') {
            if (S.busy) return toast('上一张还在生成，别急');
            if (!rec.input) return toast('这张图没有保存输入，无法重新生成');
            // 用当时的输入再生成一次（用该引擎当前的接口设置），不改动你现在正在写的提示词
            const snap = JSON.parse(JSON.stringify(rec.input));
            S.engine = rec.engine; DB.kvSet('engine', rec.engine);
            closeViewer(); go('gen');
            generate({ engine: rec.engine, draft: { mode: snap.mode, pos: snap.pos, neg: snap.neg, style: snap.style || 'normal', frame: snap.frame || 'normal', modes: { [snap.mode]: snap.m } } });
        } else if (a === 'del') {
            if (!(await confirmBox('删除这张图？删除后找不回来。', '删除'))) return;
            await DB.del('images', rec.id);
            S.images = S.images.filter(x => x.id !== rec.id);
            if (urlCache.has('t' + rec.id)) { URL.revokeObjectURL(urlCache.get('t' + rec.id)); urlCache.delete('t' + rec.id); }
            if (S.last?.recs) S.last.recs = S.last.recs.filter(x => x.id !== rec.id);
            closeViewer(); toast('已删除'); renderPage(S.tab);
        }
    };
}
function closeViewer() { const v = $('#viewer'); v.hidden = true; v.innerHTML = ''; if (viewerURL) { URL.revokeObjectURL(viewerURL); viewerURL = null; } }

/* =================================================================
   设置页
   ================================================================= */
const fld = (eng, k, label, type = 'text', extra = '') => `<div class="lbl">${label}</div><input class="inp" data-c="${eng}.${k}" type="${type}" value="${esc(S.cfg[eng][k])}" ${extra}>`;
const selF = (eng, k, label, opts) => `<div class="lbl">${label}</div><select class="sel" data-c="${eng}.${k}">${opts.map(o => { const [v, n] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(S.cfg[eng][k]) === String(v) ? 'selected' : ''}>${esc(n)}</option>`; }).join('')}</select>`;
// 更新记录（新的在上面）
const CHANGELOG = [
    ['2026-12-31 00:15', ['设置→更新 里加「点一下更新到最新版」按钮，随时手动刷新']],
    ['2026-12-31 00:10', ['NAI 的提示词改成画师串：生图页和预设都只填一串画师，不再分正面负面']],
    ['2026-12-30 03:50', ['设置里加「更新」：能看到每次更新的时间和内容']],
    ['2026-12-30 03:39', ['下载时加水印（文字、位置、大小、透明度可调）', '下载的图里写入提示词和参数；设置里能「读图里的参数」并填回', '低清预览：先出小图看构图，满意再「出大图」', '相册顶部角色文件夹，user 名字、用过的预设也自动归类', '批量排队：一行一组，挂着自己跑', '对比模式：同一种子只换一个词或参数，跑完并排对比']],
    ['2026-12-28 19:19', ['修复一直提示「有新版本」']],
    ['2026-12-28 18:05', ['大图双指放大', '相册按日期分组']],
    ['2026-12-28 17:36', ['一键不锁脸']],
    ['2026-12-28 16:03', ['双人模式可以加第二个 char（两个 char + 一个 user）']],
    ['2026-12-28 14:15', ['修复切回来时顶部空白']],
    ['2026-12-28 12:59', ['在酒馆里打开时，下载交给酒馆保存']],
    ['2026-12-28 12:31', ['能接收酒馆发来的剧情画面']],
    ['2026-12-28 12:04', ['GPT 加更多尺寸比例']],
    ['2026-12-28 04:49', ['顶部「有新版本」提示，点一下更新', '出图通知栏提醒', '界面风格可选：拍立得 / 杂志 / 系统相册']],
    ['2026-12-28 04:05', ['白色拍立得样式、纯白界面、简约底栏', '大图页顶栏贴顶']],
    ['2026-12-28 03:23', ['拍立得相机', '接口失败自动换别的接口预设']],
    ['2026-12-28 03:11', ['找回以前写的文字', '相册显示今天生成数', '相册搜提示词找图']],
    ['2026-12-28 02:47', ['双人的互动和场景合成一个框']],
    ['2026-12-28 01:53', ['相册按角色分', '相册两行筛选']],
    ['2026-12-28 01:16', ['大图页能复制场景']],
    ['2026-12-27 23:42', ['修复相册多选和标题', '修复点按闪烁']],
    ['2026-12-27 22:34', ['拍立得照片墙']],
    ['2026-12-27 20:04', ['整套界面重做，四个页面统一', '顶栏钉住、白色状态栏']],
    ['2026-12-27 19:42', ['参考图库可以移到 char / user', '全屏模式、描述框跟着字数变高', 'char 和 user 图库分开']],
    ['2026-12-27 18:37', ['日间 / 夜间一键切换']],
    ['2026-12-27 18:32', ['生成前再选画什么、张数、尺寸']],
    ['2026-12-27 18:18', ['参考图库', '生图页直接选尺寸']],
    ['2026-12-27 18:08', ['更多比例：手机壁纸、横屏等']],
    ['2026-12-27 17:59', ['锁脸只取脸，不抄衣服和姿势']],
    ['2026-12-27 17:16', ['Q版、不露脸、美食物品模式，收进「更多」']],
    ['2026-12-27 16:44', ['接口预设、最近用过的提示词、出图铃声、生成时不息屏、失败自动重试']],
    ['2026-12-27 15:50', ['NAI 支持中转 OpenAI 格式']],
    ['2026-12-27 15:38', ['一次出多张', '备份与恢复', '改图（GPT 编辑 / NAI 局部重绘、放大）']],
    ['2026-12-27 15:27', ['改名 Pictoria，可以添加到手机桌面', '生图和设置分区切换']],
    ['2026-12-27 15:10', ['拉取接口里的模型']],
    ['2026-12-27 14:54', ['第一版：人物生图工作室（GPT / NAI，char / user / 双人）']],
];
function updBlock() {
    return `<div class="card" data-sec="upd"><div class="card-t"><b>更新记录</b><span class="hd-sub" style="margin:0">共 ${CHANGELOG.length} 次</span></div>
        <button class="rb dark" style="width:100%;height:44px;margin:4px 0 12px" onclick="this.textContent='正在更新…';var g=function(){location.replace(location.pathname+'?u='+Date.now())};window.caches&&caches.keys?caches.keys().then(function(k){return Promise.all(k.map(function(x){return caches.delete(x)}))}).then(g,g):g()">点一下更新到最新版</button>
        ${CHANGELOG.map(([t, items], k) => `<div class="cl-i"><div class="cl-t">${esc(t)}${k === 0 ? '<span class="tag dark" style="margin-left:6px">最新</span>' : ''}</div><ul>${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}
        <div class="hint">时间是北京时间。</div></div>`;
}
async function renderSet() {
    const pg = $('.page[data-page=set]');
    const g = S.cfg.gpt, n = S.cfg.nai;
    pg.innerHTML = `
      <div class="hd"><div><h1>设置</h1><div class="hd-sub">GPT 和 NAI 分开设置，互不影响</div></div></div>
      ${secTabs('ssec', [['gpt', 'GPT'], ['nai', 'NAI'], ['more', '常用'], ['store', '存储'], ['upd', '更新']], S.ssec || 'gpt')}
      <div class="card" data-sec="gpt">
        ${apiBlock('gpt')}
        <div class="sub">连接</div>
        ${fld('gpt', 'base', '接口地址（官方或中转，到 /v1 为止）')}
        <div class="lbl">API Key <button class="lnk" data-eye="gpt">显示</button></div><input class="inp" data-c="gpt.key" type="password" value="${esc(g.key)}" autocomplete="off">
        <div class="lbl">模型 <button class="lnk" data-pull="gpt">拉取模型</button></div><input class="inp" data-c="gpt.model" type="text" value="${esc(g.model)}" list="gpt-models"><datalist id="gpt-models"><option>gpt-image-1</option><option>gpt-image-1-mini</option><option>dall-e-3</option></datalist>
        ${selF('gpt', 'mode', '调用方式', [['images', '图片接口 /images（官方）'], ['chat', '对话接口 /chat/completions（部分中转）']])}
        <div class="tst"><button class="gb" data-test="gpt">测试连接</button><div class="tres" data-tres="gpt">${S.tres?.gpt || '填好地址和 Key 点一下，不扣点数'}</div></div>
        <div class="sub">生图参数</div>
        <div class="grid2"><div>${selF('gpt', 'size', '尺寸', GPT_SIZES)}</div><div>${selF('gpt', 'quality', '质量', GPT_QUALITY)}</div></div>
        <div class="grid2"><div>${selF('gpt', 'background', '背景', [['auto', '自动'], ['opaque', '不透明'], ['transparent', '透明']])}</div><div>${fld('gpt', 'timeout', '超时（秒）', 'number', 'min="30" max="900"')}</div></div>
      </div>
      <div class="card" data-sec="nai">
        ${apiBlock('nai')}
        <div class="sub">连接</div>
        ${fld('nai', 'base', '接口地址')}
        <div class="lbl">Token <button class="lnk" data-eye="nai">显示</button></div><input class="inp" data-c="nai.key" type="password" value="${esc(n.key)}" autocomplete="off">
        <div class="lbl">模型 <button class="lnk" data-pull="nai">拉取模型</button></div><input class="inp" data-c="nai.model" type="text" value="${esc(n.model)}" list="nai-models"><datalist id="nai-models">${NAI_MODELS.map(m => `<option>${m}</option>`).join('')}</datalist>
        ${selF('nai', 'fmt', '接口格式', [['auto', '自动（地址以 /v1 结尾＝中转）'], ['native', 'NAI 原生 /ai/generate-image'], ['openai', '中转 OpenAI 兼容 /images/generations'], ['chat', '中转 对话 /chat/completions']])}
        <div class="tst"><button class="gb" data-test="nai">测试连接</button><div class="tres" data-tres="nai">${S.tres?.nai || '填好地址和 Key 点一下，不扣点数'}</div></div>
        <div class="sub">生图参数</div>
        <div class="lbl">尺寸</div><select class="sel" data-nsize>${NAI_SIZES.map(([w, h, t]) => `<option value="${w}x${h}" ${+n.width === w && +n.height === h ? 'selected' : ''}>${t}</option>`).join('')}${NAI_SIZES.some(([w, h]) => +n.width === w && +n.height === h) ? '' : `<option selected>${n.width}x${n.height}</option>`}</select>
        <div class="grid2"><div>${fld('nai', 'steps', '步数', 'number', 'min="1" max="50"')}</div><div>${fld('nai', 'scale', '提示词相关性 CFG', 'number', 'step="0.1" min="0" max="10"')}</div></div>
        <div class="grid2"><div>${selF('nai', 'sampler', '采样器', NAI_SAMPLERS)}</div><div>${selF('nai', 'noise', '噪声计划', NAI_NOISE)}</div></div>
        <div class="grid2"><div>${fld('nai', 'cfg_rescale', 'CFG 重缩放', 'number', 'step="0.02" min="0" max="1"')}</div><div>${fld('nai', 'seed', '种子（空=随机）', 'number')}</div></div>
        <div class="grid2"><div>${selF('nai', 'ucPreset', '负面预设', [[0, '重度'], [1, '轻度'], [2, '人物'], [3, '无']])}</div><div>${selF('nai', 'refType', '锁脸参考类型', [['character', '只取人物'], ['character&style', '人物 + 画风']])}</div></div>
        <div class="line" style="margin-top:10px"><span>自动加质量词</span><label class="sw"><input type="checkbox" data-c="nai.qualityToggle" ${n.qualityToggle ? 'checked' : ''}><i></i></label></div>
        ${fld('nai', 'timeout', '超时（秒）', 'number', 'min="30" max="900"')}
        <div class="hint">锁脸（Precise Reference）需要 4.5 模型，每张参考图官方额外扣 5 点。</div>
      </div>
      ${moreBlock()}
      <div class="card" data-sec="store">
        <div class="card-t"><b>存储</b><button class="lnk" data-act="persist">申请永久保存</button></div>
        <div class="bk">
          <button class="gb" data-act="backup">导出备份</button>
          <label class="gb ghost">导入备份<input type="file" accept=".zip,application/zip" data-restore hidden></label>
        </div>
        <label class="line"><span>备份里带上 API Key / Token</span><span class="sw"><input type="checkbox" data-bkkey ${S.bkKey !== false ? 'checked' : ''}><i></i></span></label>
        <div class="hint">备份是一个 zip：所有图（原图）、参考图、预设、分类、设置、草稿。换手机就在新手机上「导入备份」。导入是合并，同一张图会覆盖，不会删你现有的。</div>
        <div id="st-info" class="hint">读取中…</div>
      </div>
      ${updBlock()}`;
    applySec(pg, S.ssec || 'gpt');
    const si = await storageInfo();
    const mb = x => (x / 1048576).toFixed(1) + ' MB';
    const box = $('#st-info'); if (box) box.innerHTML = `图片保存在这个浏览器的本地数据库（IndexedDB）里，刷新、关闭再打开都还在。<br>已存 ${S.images.length} 张图、${S.presets.length} 个预设，占用 ${mb(si.usage)}${si.quota ? ' / 可用 ' + mb(si.quota) : ''}。<br>永久保存：${si.persisted ? '已开启（浏览器不会自动清理）' : '未开启（空间紧张时浏览器可能清理，建议点右上角申请）'}<br>注意：清除浏览器的网站数据会把图片一起删掉，重要的图请下载。`;
}
function bindSet() {
    const pg = $('.page[data-page=set]');
    pg.addEventListener('click', async e => {
        const ap = e.target.closest('[data-api]');
        if (ap) { applyApi(ap.dataset.api); renderSet(); return; }
        const aa = e.target.closest('[data-apiact]');
        if (aa) { apiAct(aa.dataset.apiact, aa.dataset.eng); return; }
        const sk = e.target.closest('[data-sndk]');
        if (sk) {
            const k = sk.dataset.sndk;
            if (k === 'custom' && !hasCustomSound()) { pg.querySelector('[data-sndup]')?.click(); return; }
            S.opt.sndKey = k; saveOpt(); playSound(k, S.opt.vol); sk.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === sk)); return;
        }
        if (e.target.closest('[data-act=wmPrev]')) { wmPreview(); return; }
        if (e.target.closest('[data-act=sndtest]')) { playSound(S.opt.sndKey, S.opt.vol); return; }
        if (e.target.closest('[data-act=sndfailtest]')) { playSound(S.opt.sndKey, S.opt.vol, true); return; }
        if (e.target.closest('[data-act=sndrm]')) { if (await confirmBox('删掉我的提示音？')) { await DB.kvSet('sndCustom', null); setCustomSound(null); if (S.opt.sndKey === 'custom') { S.opt.sndKey = 'drop'; saveOpt(); } renderSet(); } return; }
        const sb = e.target.closest('[data-seg=ssec] button'); if (!sb) return;
        S.ssec = sb.dataset.v; sb.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === sb)); applySec(pg, S.ssec); pg.scrollTop = 0;
    });
    let cfgT;
    pg.addEventListener('input', e => {
        const t = e.target;
        if (t.dataset.wmt !== undefined) { S.opt.wmText = t.value; clearTimeout(cfgT); cfgT = setTimeout(saveOpt, 400); return; }
        if (t.dataset.o === 'vol') { S.opt.vol = +t.value; t.parentNode.querySelector('em').textContent = Math.round(t.value * 100); clearTimeout(cfgT); cfgT = setTimeout(saveOpt, 300); return; }
        const c = t.dataset.c; if (!c || t.type === 'checkbox' || t.tagName === 'SELECT') return;
        const [eng, k] = c.split('.'); let v = t.value;
        if (t.type === 'number' && v !== '') v = +v;
        if (k === 'base' || k === 'key' || k === 'model') v = String(v).trim();
        S.cfg[eng][k] = v; clearTimeout(cfgT); cfgT = setTimeout(saveCfg, 400);
    });
    pg.addEventListener('change', async e => {
        const t = e.target;
        if (t.dataset.bkkey !== undefined) { S.bkKey = t.checked; DB.kvSet('bkKey', t.checked); return; }
        if (t.dataset.readmeta !== undefined) { const f = t.files && t.files[0]; t.value = ''; if (f) readMetaFile(f); return; }
        if (t.dataset.o) {
            const k = t.dataset.o; if (k === 'vol') { saveOpt(); playSound(S.opt.sndKey, S.opt.vol); return; }
            if (k === 'notify' && t.checked) {
                if (!('Notification' in window) || !('serviceWorker' in navigator)) { t.checked = false; return toast('这个浏览器不支持通知', 3000); }
                let perm = Notification.permission;
                if (perm === 'default') { try { perm = await Notification.requestPermission(); } catch (er) { } }
                if (perm !== 'granted') { t.checked = false; S.opt.notify = false; saveOpt(); return toast('通知被拒了：去手机 设置 → 应用 → 浏览器 → 通知 里打开', 4500); }
            }
            S.opt[k] = t.type === 'checkbox' ? t.checked : (k === 'theme' ? t.value : +t.value); saveOpt(); toast('已保存');
            if (k === 'notify' && t.checked) notifyGen('通知已打开', '以后切去别的 App 时，出图了会在这里提醒你', true);
            if (k === 'theme') applyTheme();
            if (t.type === 'checkbox') renderSet();
            return;
        }
        if (t.dataset.sndup !== undefined) {
            const f = t.files && t.files[0]; t.value = ''; if (!f) return;
            if (!f.type.startsWith('audio/')) return toast('请选择音频文件');
            if (f.size > 1.5 * 1024 * 1024) return toast('提示音太大了，换一个 1.5MB 以内的短音频', 3500);
            const u = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(f); }).catch(() => null);
            if (!u) return toast('读不了这个文件');
            await DB.kvSet('sndCustom', u); setCustomSound(u); S.opt.sndKey = 'custom'; saveOpt(); playSound('custom', S.opt.vol); renderSet(); return;
        }
        if (t.dataset.restore !== undefined) { const f = t.files && t.files[0]; t.value = ''; if (f) doRestore(f); return; }
        if (t.dataset.nsize !== undefined) { const [w, h] = t.value.split('x').map(Number); S.cfg.nai.width = w; S.cfg.nai.height = h; saveCfg(); toast('已保存'); return; }
        const c = t.dataset.c; if (!c) return;
        const [eng, k] = c.split('.');
        let v = t.type === 'checkbox' ? t.checked : t.value;
        if (t.type === 'number' && v !== '') v = +v;
        if (k === 'base' || k === 'key' || k === 'model') v = String(v).trim();
        S.cfg[eng][k] = v; saveCfg(); toast('已保存');
    });
    pg.addEventListener('click', async e => {
        const eye = e.target.closest('[data-eye]');
        if (eye) { const i = pg.querySelector(`[data-c="${eye.dataset.eye}.key"]`); i.type = i.type === 'password' ? 'text' : 'password'; eye.textContent = i.type === 'password' ? '显示' : '隐藏'; return; }
        const pb = e.target.closest('[data-pull]');
        if (pb) { pullModels(pb.dataset.pull, pb); return; }
        const tb = e.target.closest('[data-test]');
        if (tb) {
            const eng = tb.dataset.test, out = pg.querySelector(`[data-tres="${eng}"]`);
            if (tb.dataset.busy) return;
            // 先把还没失焦的输入框也存进去（以前要先点别处才保存，测试会拿旧值）
            pg.querySelectorAll(`[data-c^="${eng}."]`).forEach(i => {
                const k = i.dataset.c.split('.')[1]; let v = i.type === 'checkbox' ? i.checked : i.value;
                if (i.type === 'number' && v !== '') v = +v;
                if (k === 'base' || k === 'key' || k === 'model') v = String(v).trim();
                S.cfg[eng][k] = v;
            });
            saveCfg();
            tb.dataset.busy = 1; tb.classList.add('busy'); tb.innerHTML = '<span class="spin"></span>测试中…';
            out.className = 'tres'; out.textContent = '正在连接 ' + (S.cfg[eng].base || '');
            const t0 = Date.now();
            let msg, ok = true;
            try { msg = await ENGINES[eng].test(S.cfg[eng]); }
            catch (er) { ok = false; msg = er.message + (er.detail ? '\n' + er.detail : ''); }
            msg = `${ok ? '✓ ' : '✗ '}${msg}\n用时 ${((Date.now() - t0) / 1000).toFixed(1)} 秒`;
            S.tres = S.tres || {}; S.tres[eng] = msg;
            out.className = 'tres ' + (ok ? 'ok' : 'bad'); out.textContent = msg;
            delete tb.dataset.busy; tb.classList.remove('busy'); tb.textContent = '再测一次';
            return;
        }
        if (e.target.closest('[data-act=backup]')) { doBackup(); return; }
        if (e.target.closest('[data-act=persist]')) { const ok = await askPersist(); toast(ok ? '已开启永久保存' : '浏览器没有同意（安装到桌面后通常会同意）', 3000); renderSet(); }
    });
}

// 拉取模型：列出接口里的模型，点一下就选中；生图相关的排前面
const IMG_RE = /image|dall|draw|flux|imagen|banana|seedream|midjourney|mj|sd|diffusion|kolors|nai|paint|pic/i;
async function pullModels(eng, btn) {
    if (btn.dataset.busy) return;
    btn.dataset.busy = 1; const old = btn.textContent; btn.textContent = '拉取中…';
    let list = [], note = '';
    try {
        if (eng === 'gpt') list = await gptListModels(S.cfg.gpt);
        else { const r = await naiListModels(S.cfg.nai); list = r.list; note = r.from === 'builtin' ? 'NAI 官方没有模型列表接口，下面是官方现有的模型。' : '这是你中转接口返回的模型。'; }
    } catch (er) {
        toast('拉取失败：' + er.message + (er.detail ? '，' + String(er.detail).slice(0, 60) : ''), 4000);
        delete btn.dataset.busy; btn.textContent = old; return;
    }
    delete btn.dataset.busy; btn.textContent = old;
    list = [...list.filter(m => IMG_RE.test(m)), ...list.filter(m => !IMG_RE.test(m))];
    const cur = S.cfg[eng].model;
    const draw = q => list.filter(m => !q || m.toLowerCase().includes(q.toLowerCase())).map(m => `<div class="opt" data-mpick="${esc(m)}"><div class="ot"><b>${esc(m)}</b>${IMG_RE.test(m) ? '<small>生图</small>' : ''}</div><span class="lnk" style="color:var(--ink)">${m === cur ? '当前' : ''}</span></div>`).join('') || '<div class="empty">没有匹配的模型</div>';
    openSheet(`${ENG[eng]} 模型 · ${list.length} 个`, `${note ? `<div class="hint" style="margin:0 0 10px">${note}</div>` : ''}<input class="inp" id="m-q" placeholder="搜索模型"><div id="m-list" style="margin-top:6px">${draw('')}</div>`, sh => {
        sh.querySelector('#m-q').oninput = e => { sh.querySelector('#m-list').innerHTML = draw(e.target.value.trim()); };
        sh.querySelector('#m-list').onclick = e => {
            const o = e.target.closest('[data-mpick]'); if (!o) return;
            S.cfg[eng].model = o.dataset.mpick; saveCfg(); closeSheet(); toast('已选 ' + o.dataset.mpick); renderSet();
        };
    });
}

/* =================================================================
   备份与恢复
   ================================================================= */
async function doBackup() {
    toast('正在打包备份…', 8000);
    try {
        const files = [], images = [], refs = [];
        for (const r of await DB.all('images')) {
            const { blob, thumb, ...meta } = r;
            const f = `images/${r.id}.${extOf(blob)}`;
            files.push({ name: f, data: blob });
            if (thumb) files.push({ name: `thumbs/${r.id}.jpg`, data: thumb });
            images.push({ ...meta, file: f, thumbFile: thumb ? `thumbs/${r.id}.jpg` : '' });
        }
        for (const r of await DB.all('refs')) {
            const f = `refs/${r.id}.${extOf(r.blob)}`;
            files.push({ name: f, data: r.blob });
            refs.push({ id: r.id, time: r.time, file: f, name: r.name, saved: !!r.saved, role: r.role });
        }
        const cfg = JSON.parse(JSON.stringify(S.cfg));
        if (S.bkKey === false) { cfg.gpt.key = ''; cfg.nai.key = ''; }
        const apis = JSON.parse(JSON.stringify(S.apis));
        if (S.bkKey === false) apis.forEach(a => { a.key = ''; });
        const data = { app: 'Pictoria', ver: 1, time: Date.now(), cfg, draft: S.draft, cats: S.cats, engine: S.engine, presets: await DB.all('presets'), images, refs, opt: S.opt, apis, hist: S.hist };
        files.unshift({ name: 'backup.json', data: JSON.stringify(data) });
        saveBlob(await makeZip(files), `Pictoria备份_${stamp(Date.now())}_${images.length}张.zip`);
        toast(`备份好了：${images.length} 张图、${data.presets.length} 个预设`, 3500);
    } catch (e) { toast('备份失败：' + e.message, 5000); }
}
async function doRestore(file) {
    let data, map;
    try {
        const list = await readZip(await file.arrayBuffer());
        map = new Map(list.map(f => [f.name, f.data]));
        const j = map.get('backup.json'); if (!j) throw new Error('这不是 Pictoria 的备份文件');
        data = JSON.parse(new TextDecoder().decode(j));
    } catch (e) { return toast('读不了这个文件：' + e.message, 4500); }
    const n = (data.images || []).length, p = (data.presets || []).length;
    if (!(await confirmBox(`导入备份：${n} 张图、${p} 个预设，还有设置和草稿。和现有的合并，同一张图会覆盖。`, '导入', false))) return;
    toast('正在导入…', 10000);
    try {
        const typeOf = name => /\.jpe?g$/i.test(name) ? 'image/jpeg' : /\.webp$/i.test(name) ? 'image/webp' : 'image/png';
        for (const r of data.refs || []) { const d = map.get(r.file); if (d) await DB.put('refs', { id: r.id, time: r.time, name: r.name, saved: !!r.saved, role: r.role, blob: new Blob([d], { type: typeOf(r.file) }) }); }
        for (const r of data.images || []) {
            const d = map.get(r.file); if (!d) continue;
            const { file, thumbFile, ...meta } = r;
            const blob = new Blob([d], { type: typeOf(file) });
            let thumb = thumbFile && map.get(thumbFile) ? new Blob([map.get(thumbFile)], { type: 'image/jpeg' }) : null;
            if (!thumb) thumb = (await makeThumb(blob)).thumb;
            await DB.put('images', { ...meta, blob, thumb });
        }
        for (const pr of data.presets || []) await DB.put('presets', pr);
        if (data.cfg) {
            const c = merge({ gpt: { ...GPT_DEFAULTS }, nai: { ...NAI_DEFAULTS } }, data.cfg);
            for (const e of ['gpt', 'nai']) if (!c[e].key && S.cfg[e].key) c[e].key = S.cfg[e].key;   // 备份没带 Key 就保留现在的
            S.cfg = c; await DB.kvSet('cfg', S.cfg);
        }
        if (data.draft) { S.draft = merge({ gpt: draftDefault(), nai: draftDefault() }, data.draft); await DB.kvSet('draft', S.draft); }
        if (data.cats) { S.cats = merge(S.cats, data.cats); await DB.kvSet('cats', S.cats); }
        if (data.opt) { S.opt = { ...OPT_DEFAULTS, ...data.opt }; await DB.kvSet('opt', S.opt); }
        if (Array.isArray(data.apis)) {   // 接口预设按 id 合并；备份没带 Key 的保留现在的
            for (const a of data.apis) { const old = S.apis.find(x => x.id === a.id); if (old) { if (!a.key) a.key = old.key; Object.assign(old, a); } else S.apis.push(a); }
            await DB.kvSet('apis', S.apis);
        }
        if (data.hist) { for (const e of ['gpt', 'nai']) { for (const h of (data.hist[e] || [])) pushHist(e, h.pos, h.neg, h.t, true); } saveHist(); }
        S.presets = await DB.all('presets');
        S.images = (await DB.all('images')).map(stripBlob);
        toast(`导入完成：${n} 张图、${p} 个预设`, 3500);
        renderPage(S.tab);
    } catch (e) { toast('导入到一半出错：' + e.message, 5000); }
}

/* =================================================================
   常用功能：接口预设、最近提示词、提醒与重试
   ================================================================= */
function apiLabel(eng) {
    const a = S.apis.find(x => x.id === S.cfg[eng].apiId && x.engine === eng);
    return `${ENG[eng]}  ${a ? a.name : (S.cfg[eng].model || '未设置')}`;
}
function apisOf(eng) { return S.apis.filter(a => a.engine === eng); }
function apiBlock(eng) {
    const list = apisOf(eng), cur = S.cfg[eng].apiId;
    return `<div class="sub">接口预设</div>
      ${list.length ? `<div class="seg apis">${list.map(a => `<button class="${a.id === cur ? 'on' : ''}" data-api="${a.id}">${esc(a.name)}</button>`).join('')}</div>`
        : '<div class="hint" style="margin:6px 0 10px">把下面的地址、Key、模型存成预设，起个名字，以后点一下就切换。</div>'}
      <div class="pact apiact"><button class="pri" data-apiact="new" data-eng="${eng}">存为新预设</button>${list.some(a => a.id === cur) ? `<button data-apiact="save" data-eng="${eng}">更新当前预设</button><button data-apiact="rename" data-eng="${eng}">改名</button><button class="dng" data-apiact="del" data-eng="${eng}">删除</button>` : ''}</div>`;
}
function applyApi(id) {
    const a = S.apis.find(x => x.id === id); if (!a) return;
    for (const k of API_KEYS[a.engine]) if (a[k] !== undefined) S.cfg[a.engine][k] = a[k];
    S.cfg[a.engine].apiId = a.id; saveCfg();
    S.tres = S.tres || {}; delete S.tres[a.engine];
    toast('已切换到 ' + a.name);
}
function askName(title, val = '') {
    return new Promise(res => {
        let done = false;
        openSheet(title, `<input class="inp" id="nm-in" maxlength="20" placeholder="比如：官方、某某中转" value="${esc(val)}"><div class="pact" style="border-top:0"><button class="pri" id="nm-ok">保存</button></div>`, sh => {
            const i = sh.querySelector('#nm-in'); setTimeout(() => i.focus(), 250);
            const ok = () => { const v = i.value.trim(); if (!v) return toast('名字不能为空'); done = true; closeSheet(); res(v); };
            sh.querySelector('#nm-ok').onclick = ok;
            i.onkeydown = e => { if (e.key === 'Enter') ok(); };
        });
        const iv = setInterval(() => { if (!$('#sheet')?.classList.contains('show')) { clearInterval(iv); if (!done) res(null); } }, 300);
    });
}
function readConn(eng) {   // 先把还没失焦的输入框存进去
    const pg = $('.page[data-page=set]');
    pg?.querySelectorAll(`[data-c^="${eng}."]`).forEach(i => {
        const k = i.dataset.c.split('.')[1]; if (!API_KEYS[eng].includes(k)) return;
        S.cfg[eng][k] = String(i.value).trim();
    });
}
async function apiAct(act, eng) {
    readConn(eng);
    const cur = S.apis.find(x => x.id === S.cfg[eng].apiId && x.engine === eng);
    if (act === 'new') {
        const name = await askName(`存为 ${ENG[eng]} 接口预设`); if (!name) return;
        if (apisOf(eng).some(a => a.name === name)) return toast('已经有叫「' + name + '」的预设了');
        const a = { id: uid(), engine: eng, name };
        for (const k of API_KEYS[eng]) a[k] = S.cfg[eng][k];
        S.apis.push(a); S.cfg[eng].apiId = a.id; saveApis(); saveCfg(); toast('已存为「' + name + '」');
    } else if (act === 'save' && cur) {
        for (const k of API_KEYS[eng]) cur[k] = S.cfg[eng][k];
        saveApis(); toast('「' + cur.name + '」已更新');
    } else if (act === 'rename' && cur) {
        const name = await askName('改名', cur.name); if (!name) return;
        cur.name = name; saveApis();
    } else if (act === 'del' && cur) {
        if (!(await confirmBox(`删除接口预设「${cur.name}」？现在填着的地址和 Key 不会清空。`, '删除'))) return;
        S.apis = S.apis.filter(x => x !== cur); S.cfg[eng].apiId = ''; saveApis(); saveCfg();
    }
    renderSet();
}
function switchApi(eng) {
    const list = apisOf(eng), cur = S.cfg[eng].apiId;
    if (!list.length) { toast('还没有接口预设，去「设置」里存一个', 3000); S.ssec = eng; go('set'); return; }
    openSheet(`切换 ${ENG[eng]} 接口`, list.map(a => `<div class="opt" data-sw="${a.id}"><div class="ot"><b>${esc(a.name)}</b><small>${esc(a.model || '')}${a.base ? '  ' + esc(a.base.replace(/^https?:\/\//, '')) : ''}</small></div><span class="lnk" style="color:var(--ink)">${a.id === cur ? '当前' : ''}</span></div>`).join(''), sh => {
        sh.querySelector('.sh-b').onclick = e => { const o = e.target.closest('[data-sw]'); if (!o) return; applyApi(o.dataset.sw); closeSheet(); renderGen(); };
    });
}

// 出图后通知栏提醒（只在切去别的 App、页面看不见时发）
function notifyGen(title, body, force) {
    try {
        if (!S.opt.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
        if (!force && !document.hidden) return;
        navigator.serviceWorker.ready.then(r => r.showNotification('Pictoria · ' + title, { body, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'pt-gen', renotify: true })).catch(() => { });
    } catch (e) { }
}
function pushHist(eng, pos, neg, t, silent) {
    pos = String(pos || '').trim(); neg = String(neg || '').trim();
    if (!pos && !neg) return;
    const h = S.hist[eng] = (S.hist[eng] || []).filter(x => !(x.pos === pos && x.neg === neg));
    h.unshift({ pos, neg, t: t || Date.now() });
    h.sort((a, b) => b.t - a.t); h.length = Math.min(h.length, 30);
    if (!silent) saveHist();
}
// 写过的场景 / 提示词自动留底：改掉、删掉、生成时都会记一份，写没了能找回
const TH_KEY = 'pt-txt-hist';
const thAll = () => { try { return JSON.parse(localStorage.getItem(TH_KEY) || '[]'); } catch (e) { return []; } };
function thPush(f, text, eng, mode) {
    text = String(text || '').trim(); if (!text) return;
    let h = thAll().filter(x => !(x.f === f && x.text === text));
    h.unshift({ f, text, eng: eng || S.engine, mode: mode || '', t: Date.now() });
    h = h.slice(0, 120);
    try { localStorage.setItem(TH_KEY, JSON.stringify(h)); } catch (e) { }
}
function pickTextHist(fs) {
    const name = { scene: '场景', pos: '正面', neg: '负面' };
    const list = () => thAll().filter(x => fs.includes(x.f));
    const draw = () => { const h = list(); return h.length ? h.map((x, i) => `<div class="opt hist" data-thi="${i}"><div class="ot"><b class="ht">${esc(x.text.slice(0, 160))}</b><small>${name[x.f]} · ${ENG[x.eng] || ''} · ${fmtTime(x.t)}</small></div></div>`).join('') : '<div class="empty">还没有记录<br>改动、删除、生成时会自动存一份</div>'; };
    openSheet('找回以前写的', `<div id="th-list">${draw()}</div>`, sh => {
        sh.querySelector('.sh-b').onclick = async e => {
            const o = e.target.closest('[data-thi]'); if (!o) return;
            const it = list()[+o.dataset.thi]; if (!it) return;
            const d = D(), cur = it.f === 'scene' ? (M().scene || '') : d[it.f];
            if (cur.trim() && cur.trim() !== it.text && !(await confirmBox(`用这条替换现在的${name[it.f]}？现在的也会存进记录。`, '替换', false))) return;
            thPush(it.f, cur, S.engine, d.mode);
            if (it.f === 'scene') M().scene = it.text; else d[it.f] = it.text;
            saveDraft(); closeSheet(); renderGen(); toast('已找回');
        };
    });
}
function pickHist() {
    const eng = S.engine;
    const draw = () => {
        const h = S.hist[eng] || [];
        return h.length ? h.map((x, i) => `<div class="opt hist" data-hi="${i}"><div class="ot"><b class="ht">${esc(x.pos || '（没有正面）')}</b>${x.neg ? `<small>负面：${esc(x.neg)}</small>` : ''}<small>${fmtTime(x.t)}</small></div><button class="xbtn" data-hx="${i}">✕</button></div>`).join('')
            + '<div class="pact" style="border-top:0"><button class="dng" data-hclr>清空全部</button></div>'
            : '<div class="empty">还没有记录<br>每次点「生成」会自动记下当时的提示词</div>';
    };
    openSheet(`最近用过 ${ENG[eng]}`, `<div id="h-list">${draw()}</div>`, sh => {
        sh.querySelector('.sh-b').onclick = async e => {
            const x = e.target.closest('[data-hx]');
            if (x) { S.hist[eng].splice(+x.dataset.hx, 1); saveHist(); sh.querySelector('#h-list').innerHTML = draw(); return; }
            if (e.target.closest('[data-hclr]')) { if (await confirmBox(`清空 ${ENG[eng]} 的最近提示词记录？`, '清空')) { S.hist[eng] = []; saveHist(); } pickHist(); return; }
            const o = e.target.closest('[data-hi]'); if (!o) return;
            const it = S.hist[eng][+o.dataset.hi];
            const d = D();
            if ((d.pos.trim() || d.neg.trim()) && !(d.pos === it.pos && d.neg === it.neg) && !(await confirmBox('用这条替换现在的正面和负面提示词？', '替换', false))) return;
            d.pos = it.pos; d.neg = it.neg; saveDraft(); closeSheet(); S.gsec = 'prompt'; renderGen(); toast('已填回提示词');
        };
    });
}

function moreBlock() {
    const o = S.opt, chip = (k, t) => `<button class="${o.sndKey === k ? 'on' : ''}" data-sndk="${k}">${t}</button>`;
    return `<div class="card" data-sec="more">
        <div class="sub">外观</div>
        <select class="sel" data-o="theme" style="margin-top:8px">${[['light', '日间（白）'], ['dark', '夜间（黑）']].map(([k, t]) => `<option value="${k}" ${(o.theme === 'dark' ? 'dark' : 'light') === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <div class="sub" style="margin-top:26px">出图提示音</div>
        <div class="line"><span>出图时响铃</span><label class="sw"><input type="checkbox" data-o="snd" ${o.snd ? 'checked' : ''}><i></i></label></div>
        ${o.snd ? `<div class="lbl">铃声（点一下试听）</div>
        <div class="seg snds">${Object.entries(SOUNDS).map(([k, v]) => chip(k, v[0])).join('')}${chip('custom', hasCustomSound() ? '我的铃声' : '＋ 上传')}</div>
        <input type="file" accept="audio/*" data-sndup hidden>
        ${hasCustomSound() ? '<div class="pact" style="border-top:0;padding-top:0;margin-top:2px"><button data-act="sndup2" onclick="this.closest(\'.card\').querySelector(\'[data-sndup]\').click()">换一个我的铃声</button><button class="dng" data-act="sndrm">删掉我的铃声</button></div>' : ''}
        <div class="rng" style="margin-top:10px"><span>音量</span><input type="range" min="0.05" max="1" step="0.05" value="${o.vol}" data-o="vol"><em>${Math.round(o.vol * 100)}</em></div>
        <div class="line" style="margin-top:6px"><span>失败时也响（低一点的声音）</span><label class="sw"><input type="checkbox" data-o="sndFail" ${o.sndFail ? 'checked' : ''}><i></i></label></div>
        <div class="hint">手机要先在页面上点过一下才能出声。生成中切去别的 App 也会尽量响，但有的手机会把后台网页的声音掐掉。</div>` : ''}
        <div class="sub">出图通知</div>
        <div class="line"><span>切去别的 App 时，出好了在通知栏提醒</span><label class="sw"><input type="checkbox" data-o="notify" ${o.notify ? 'checked' : ''}><i></i></label></div>
        <div class="hint">第一次打开会问你要通知权限，点「允许」。最好先把 Pictoria 添加到主屏幕再用，提醒更稳。</div>
        <div class="sub">生成时不息屏</div>
        <div class="line"><span>生成期间屏幕保持常亮</span><label class="sw"><input type="checkbox" data-o="wake" ${o.wake ? 'checked' : ''}><i></i></label></div>
        <div class="hint">${wakeSupported() ? '出完图或取消后自动恢复正常息屏。' : '这个浏览器不支持保持常亮，开着也没效果。'}</div>
        <div class="sub">失败自动重试</div>
        <div class="line"><span>超时、网络断、服务器出错时自动重试</span><label class="sw"><input type="checkbox" data-o="retry" ${o.retry ? 'checked' : ''}><i></i></label></div>
        ${o.retry ? `<div class="grid2"><div><div class="lbl">最多重试</div><select class="sel" data-o="retryN">${[1, 2, 3, 5].map(n => `<option value="${n}" ${+o.retryN === n ? 'selected' : ''}>${n} 次</option>`).join('')}</select></div>
          <div><div class="lbl">每次间隔</div><select class="sel" data-o="retryWait">${[2, 5, 10, 20].map(n => `<option value="${n}" ${+o.retryWait === n ? 'selected' : ''}>${n} 秒</option>`).join('')}</select></div></div>
        <div class="hint">Key 不对、余额不足、参数被拒、你自己点了取消，这些不会重试。</div>` : ''}
        <div class="line" style="margin-top:10px"><span>还不行就换别的接口预设试</span><label class="sw"><input type="checkbox" data-o="apiFallback" ${o.apiFallback !== false ? 'checked' : ''}><i></i></label></div>
        <div class="hint">要先在 ${'「设置」'}里存两个以上同类接口预设才有用。这次换了接口不会改你选的默认接口。</div>
        <div class="sub">下载时加水印</div>
        <div class="line"><span>保存/下载的图自动加上签名</span><label class="sw"><input type="checkbox" data-o="wm" ${o.wm ? 'checked' : ''}><i></i></label></div>
        ${o.wm ? `<div class="lbl">水印文字</div><input class="inp" data-wmt placeholder="比如：@你的名字" value="${esc(o.wmText || '')}">
        <div class="grid2"><div><div class="lbl">位置</div><select class="sel" data-o="wmPos">${[[0, '右下'], [1, '左下'], [2, '右上'], [3, '左上'], [4, '正中']].map(([k, t]) => `<option value="${k}" ${+o.wmPos === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
          <div><div class="lbl">大小</div><select class="sel" data-o="wmSize">${[[2, '小'], [3, '中'], [4, '大'], [6, '特大']].map(([k, t]) => `<option value="${k}" ${+o.wmSize === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>
        <div class="lbl">不透明度</div><select class="sel" data-o="wmAlpha">${[30, 45, 60, 80, 100].map(k => `<option value="${k}" ${+o.wmAlpha === k ? 'selected' : ''}>${k}%</option>`).join('')}</select>
        <div class="pact" style="border-top:0;padding-top:6px"><button data-act="wmPrev">看看效果</button></div>` : ''}
        <div class="hint">只加在下载、保存出去的图上，相册里的原图不变。</div>
        <div class="sub">下载时写入提示词</div>
        <div class="line"><span>把提示词和参数写进图片里</span><label class="sw"><input type="checkbox" data-o="meta" ${o.meta !== false ? 'checked' : ''}><i></i></label></div>
        <div class="hint">写进 PNG 文件里（和 NAI、SD WebUI 同一种写法），别人拿到图能读出来。JPG / WEBP 会转成 PNG 再写。注意：发到微信、QQ 这类会压缩图片的地方，参数会被删掉，要按「原图」发或发文件。</div>
        <div class="pact" style="border-top:0;padding-top:6px"><label class="pri" style="cursor:pointer">读图里的参数<input type="file" accept="image/png,image/*" data-readmeta hidden></label></div>
      </div>`;
}

/* =================================================================
   改图：GPT 编辑 / NAI 图生图、局部重绘、放大
   ================================================================= */
async function openRetouch(rec) {
    let box = $('#retouch');
    if (!box) { box = document.createElement('div'); box.id = 'retouch'; $('#app').appendChild(box); }
    const R = { eng: rec.engine, brush: false, size: 40, painted: false, busy: false, ctl: null, strength: 0.55 };
    const naiTxt = rec.engine === 'nai' ? String(rec.pos || '').split(' | ')[0] : '';
    const url = URL.createObjectURL(rec.blob);
    const draw = () => {
        const nai = R.eng === 'nai';
        box.innerHTML = `
          <div class="vw-h"><button class="xbtn" data-rx>✕</button><b>改图</b><div class="seg eng" data-reng>${['gpt', 'nai'].map(k => `<button class="${R.eng === k ? 'on' : ''}" data-v="${k}">${ENG[k]}</button>`).join('')}</div></div>
          <div class="rt-b">
            <div class="rt-stage"><div class="rt-wrap"><img src="${url}" alt=""><canvas></canvas></div></div>
            <div class="rt-tools">
              <button class="chip ${R.brush ? 'on' : ''}" data-rt="brush">${R.brush ? '涂抹中' : '涂抹区域'}</button>
              <input type="range" min="10" max="120" step="2" value="${R.size}" data-rt-size ${R.brush ? '' : 'disabled'}>
              <button class="chip" data-rt="clear">清除</button>
            </div>
            <div class="hint" style="margin:2px 0 10px">${R.brush ? '在图上涂出要改的地方，只重画涂掉的那一块。' : '不涂就是整张图按你写的改；点「涂抹区域」可以只改一块。'}</div>
            <textarea class="ta sm" data-rt-txt placeholder="${nai ? '整张图的 tag：1girl, red dress, beach…（改哪里就把那部分 tag 换掉）' : '要改成什么：换成红色连衣裙 / 背景换成海边 / 头发改短…'}">${esc(R.txt ?? (nai ? naiTxt : ''))}</textarea>
            ${nai ? `<div class="rng" style="margin-top:12px"><span>幅度</span><input type="range" min="0.1" max="1" step="0.05" value="${R.strength}" data-rt-str><em>${R.strength.toFixed(2)}</em></div><div class="hint">幅度小 = 只微调，幅度大 = 改得多。</div>` : ''}
            <div class="rt-err"></div>
          </div>
          <div class="rt-f">${nai ? `<button class="gb ghost" data-rt="up">放大 4×</button>` : ''}<button class="gb" data-rt="go">开始改图</button></div>`;
        setupCanvas();
    };
    let cv, g, last = null;
    const setupCanvas = () => {
        cv = box.querySelector('canvas'); const im = box.querySelector('img');
        const fit = () => { cv.width = rec.w; cv.height = rec.h; if (R.maskData) g.putImageData(R.maskData, 0, 0); };
        g = cv.getContext('2d');
        if (im.complete) fit(); else im.onload = fit;
        cv.style.pointerEvents = R.brush ? 'auto' : 'none';
        const pos = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * cv.width / b.width, (e.clientY - b.top) * cv.height / b.height, cv.width / b.width]; };
        cv.onpointerdown = e => { if (!R.brush) return; cv.setPointerCapture(e.pointerId); last = pos(e); dot(last, last); };
        cv.onpointermove = e => { if (!last) return; const p = pos(e); dot(last, p); last = p; };
        cv.onpointerup = cv.onpointercancel = () => { if (last) { last = null; R.maskData = g.getImageData(0, 0, cv.width, cv.height); } };
    };
    const dot = (a, b) => {
        g.strokeStyle = '#ff3b6b'; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = R.size * a[2];
        g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); R.painted = true;
    };
    const close = () => { if (R.busy) R.ctl?.abort(); box.remove(); URL.revokeObjectURL(url); };
    const err = (m, d) => { const el = box.querySelector('.rt-err'); if (el) el.innerHTML = `<div class="err"><b>${esc(m)}</b>${d ? `<pre>${esc(d)}</pre>` : ''}</div>`; };
    const run = async kind => {
        if (R.busy) { R.ctl?.abort(); return; }
        if (S.busy) return toast('生图页还在生成，等它出完');
        const txt = (box.querySelector('[data-rt-txt]')?.value || '').trim();
        if (kind === 'go' && !txt) return toast(R.eng === 'nai' ? '写一下整张图的 tag' : '写一下要改成什么');
        const cfg = { ...S.cfg[R.eng] };
        R.busy = true; R.ctl = new AbortController();
        const btn = box.querySelector(`[data-rt="${kind}"]`), t0 = Date.now();
        box.querySelectorAll('.rt-f .gb').forEach(b => { if (b !== btn) b.disabled = true; });
        btn.classList.add('busy');
        const tick = setInterval(() => { btn.innerHTML = `<span class="spin"></span>${Math.round((Date.now() - t0) / 1000)}s · 点我取消`; }, 500);
        err('', ''); box.querySelector('.rt-err').innerHTML = '';
        let mask = null;
        if (kind === 'go' && R.painted) { mask = document.createElement('canvas'); mask.width = cv.width; mask.height = cv.height; mask.getContext('2d').drawImage(cv, 0, 0); }
        try {
            const job = { blob: rec.blob, w: rec.w, h: rec.h, mask, text: txt, neg: R.eng === 'nai' ? (rec.engine === 'nai' ? rec.neg : '') : '', strength: R.strength };
            const out = kind === 'up' ? await naiUpscale(job, cfg, R.ctl.signal) : R.eng === 'gpt' ? await gptEdit(job, cfg, R.ctl.signal) : await naiEdit(job, cfg, R.ctl.signal);
            const { thumb, w, h } = await makeThumb(out.blob);
            const n = {
                id: uid(), time: Date.now(), engine: R.eng, mode: rec.mode, model: out.model,
                pos: kind === 'up' ? rec.pos : (R.eng === 'gpt' ? '改图：' + txt : out.prompt), neg: job.neg || '',
                params: { ...out.params, from: rec.id }, w, h, fav: false, input: rec.input, refs: rec.refs || [], blob: out.blob, thumb,
            };
            await DB.put('images', n); S.images.push(stripBlob(n)); askPersist();
            clearInterval(tick); R.busy = false;
            close(); toast(kind === 'up' ? `放大好了：${w}×${h}，已存进相册` : '改好了，已存进相册');
            if (S.tab === 'album') renderAlbum();
            openViewer(n.id);
            return;
        } catch (e) {
            const ge = e instanceof GenError ? e : new GenError('改图失败', e?.message || String(e), true);
            err(ge.message, ge.detail);
        }
        clearInterval(tick); R.busy = false;
        box.querySelectorAll('.rt-f .gb').forEach(b => { b.disabled = false; b.classList.remove('busy'); });
        btn.textContent = kind === 'up' ? '放大 4×' : '开始改图';
    };
    box.onclick = e => {
        if (e.target.closest('[data-rx]')) return close();
        const eb = e.target.closest('[data-reng] button');
        if (eb) { if (R.busy) return; R.txt = box.querySelector('[data-rt-txt]').value; if (eb.dataset.v !== R.eng) { R.eng = eb.dataset.v; R.txt = R.eng === 'nai' ? naiTxt : ''; } draw(); return; }
        const b = e.target.closest('[data-rt]'); if (!b) return;
        const k = b.dataset.rt;
        if (k === 'brush') { R.txt = box.querySelector('[data-rt-txt]').value; R.brush = !R.brush; draw(); }
        else if (k === 'clear') { g.clearRect(0, 0, cv.width, cv.height); R.painted = false; R.maskData = null; }
        else run(k);
    };
    box.oninput = e => {
        if (e.target.matches('[data-rt-size]')) R.size = +e.target.value;
        if (e.target.matches('[data-rt-str]')) { R.strength = +e.target.value; e.target.parentNode.querySelector('em').textContent = R.strength.toFixed(2); }
    };
    draw();
}

/* ---------------- 启动 ---------------- */
bindGen(); bindPreset(); bindAlbum(); bindSet();
// 样式自检：手机缓存了旧 style.css 时（新功能没样式），自动强制重新加载一次
setTimeout(() => {
    const t = document.createElement('div'); t.className = 'tres'; t.style.position = 'absolute'; t.style.visibility = 'hidden'; document.body.appendChild(t);
    const ok = getComputedStyle(t).borderRadius !== '0px'; t.remove();
    if (!ok) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'style.css?fresh=' + Date.now(); document.head.appendChild(l); }
}, 600);
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#viewer').hidden) closeViewer(); else closeSheet(); } });
window.addEventListener('popstate', () => { if (!$('#viewer').hidden) closeViewer(); });
boot();
window.__studio = { S, DB };

/* ---------------- 酒馆插件小窗：接收剧情画面，按它生成 ---------------- */
const IN_ST = window.parent !== window;
function toParent(msg) { if (IN_ST) try { window.parent.postMessage({ src: 'pictoria', ...msg }, '*'); } catch (e) { } }
window.addEventListener('message', async e => {
    const d = e.data; if (!d || d.src !== 'pictoria-st') return;
    if (d.type === 'ping') return toParent({ type: 'ready', busy: !!S.busy });
    if (d.type === 'scene') {
        const eng = S.engine, dr = S.draft[eng], m = dr.modes[dr.mode];
        const text = String(d.scene || '').trim(); if (!text) return;
        if (m.scene && m.scene.trim() && m.scene.trim() !== text) thPush('scene', m.scene, eng, dr.mode);   // 原来写的场景先留底
        if (dr.mode === 'obj') m.subject = text; else m.scene = text;
        saveDraft();
        if (S.tab !== 'gen') go('gen'); else renderGen();
        if (d.generate) {
            if (S.busy) { toast('上一张还在生成，这次只填好了场景'); return toParent({ type: 'busy' }); }
            toast('按剧情生成中…');
            const seq = S._doneSeq || 0;
            await generate();
            if ((S._doneSeq || 0) === seq) toParent({ type: 'done', ok: 0, fail: 0, error: S.last?.error?.message || '没开始生成（比如没填 Key 或没写人物），去小窗里看' });
        } else toast('已按剧情填好场景');
    }
});
if (IN_ST) { document.documentElement.classList.add('in-st'); setTimeout(() => toParent({ type: 'ready' }), 1500); }
