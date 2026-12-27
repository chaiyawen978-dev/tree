// 人物生图工作室：页面与状态
// GPT 和 NAI 各自独立：配置(cfg.gpt / cfg.nai)、草稿(draft.gpt / draft.nai)、预设(engine 字段)、生成记录(engine 字段)
import { DB, uid, askPersist, storageInfo } from './db.js';
import { GenError, makeThumb, shrinkImage, fmtTime, esc } from './util.js';
import { GPT_DEFAULTS, GPT_SIZES, GPT_QUALITY, gptGenerate, gptTest, gptListModels } from './gpt.js?v=3';
import { NAI_DEFAULTS, NAI_MODELS, NAI_SAMPLERS, NAI_NOISE, NAI_SIZES, naiGenerate, naiTest, naiListModels } from './nai.js?v=3';

const $ = (s, r = document) => r.querySelector(s);
const ENG = { gpt: 'gpt', nai: 'nai' };
const MODE = { char: 'char', user: 'user', duo: '双人' };
const DEFAULT_CATS = ['人物外貌', '服装', '场景', '动作', '画风', '光影', '双人互动', '其他'];
const ENGINES = { gpt: { gen: gptGenerate, test: gptTest }, nai: { gen: naiGenerate, test: naiTest } };

const slot = () => ({ name: '', desc: '', refId: null, lock: true, strength: 0.8, fidelity: 1 });
const draftDefault = () => ({
    mode: 'char', pos: '', neg: '',
    modes: {
        char: { char: slot(), scene: '' },
        user: { user: slot(), scene: '' },
        duo: { char: slot(), user: slot(), scene: '', interaction: '', swap: false, naiLock: 'char' },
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
};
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
        S.presets = await DB.all('presets');
        S.images = (await DB.all('images')).map(stripBlob);
    } catch (e) { toast('本地数据库打不开：' + e.message, 5000); }
    bindNav();
    renderAll();
}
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
        openSheet('请确认', `<div style="font-size:14.5px;margin:4px 2px 16px">${esc(text)}</div><div class="grid2"><button class="rb" data-n style="height:44px;background:#f4f4f6;border-radius:12px">取消</button><button class="rb dark" data-y style="height:44px;${danger ? 'background:#c0473c' : ''}">${esc(okText)}</button></div>`, sh => {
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
      <div class="card-t"><b><span class="tag dark">${role}</span><span class="tag">${role === 'char' ? '角色' : '我'}</span></b>${duo ? `<button class="lnk" data-act="pull" data-role="${role}">从单人模式带入</button>` : ''}</div>
      <div class="person">
        <div class="refbox ${p.refId ? 'has' : ''}" data-refbox="${role}">
          ${p.refId ? `<img data-refimg="${p.refId}" alt=""><button class="refx" data-act="unref" data-role="${role}">✕</button>` : `<div class="plus">＋</div>参考图<input type="file" accept="image/*" data-upload="${role}">`}
        </div>
        <div class="pr">
          <input class="inp" placeholder="名字（可不填）" value="${esc(p.name)}" data-f="name" data-role="${role}">
          ${lockUI}
          ${noRef ? '<div class="hint warn">锁脸要先传参考图</div>' : ''}
        </div>
      </div>
      <div class="lbl">人物描述</div>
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
    let people = '';
    if (mode === 'char') people = personCard('char', m.char, mode);
    else if (mode === 'user') people = personCard('user', m.user, mode);
    else {
        people = personCard('char', m.char, mode) + personCard('user', m.user, mode);
        people += `<div class="card" data-sec="duo"><div class="card-t"><b>双人设置</b></div>
          ${eng === 'nai' ? `<div class="lbl">锁脸对象</div>
            <div class="seg" data-seg="naiLock">${['char', 'user', 'none'].map(k => `<button class="${m.naiLock === k ? 'on' : ''}" data-v="${k}">${{ char: '锁 char', user: '锁 user', none: '都不锁' }[k]}</button>`).join('')}</div>
            <div class="hint">NAI 同时用两张角色参考会把两个人的脸混在一起，所以双人一次只锁一个人的脸，另一个人靠各自的描述分开（每人单独一段提示词、单独一个位置）。</div>
            <div class="line" style="margin-top:8px"><span>位置</span><button class="chip" data-act="swap">${m.swap ? 'user 左 · char 右' : 'char 左 · user 右'} ⇄</button></div>`
                : `<div class="hint">两张参考图会按「图1 = char、图2 = user」发给 GPT，并写明每个人的脸只能来自自己的参考图。</div>`}
          <div class="lbl">双人互动</div>
          <textarea class="ta sm" placeholder="${eng === 'gpt' ? '两人在做什么、站位、眼神…' : 'tag：holding hands, looking at each other…'}" data-f="interaction">${esc(m.interaction)}</textarea>
        </div>`;
    }
    const last = S.last && S.last.engine === eng ? S.last : null;
    let res = '';
    if (S.busy && S.busyEngine === eng) res = `<div class="card result" data-sec="res"><div class="pending">正在生成，可以先去别的页面</div></div>`;
    else if (last?.error) res = `<div class="card" data-sec="res"><div class="err"><b>${esc(last.error.message)}</b>${last.error.detail ? `<pre>${esc(last.error.detail)}</pre>` : ''}</div>${last.error.retry ? '<div class="pact"><button class="pri" data-act="gen">重试</button></div>' : ''}</div>`;
    else if (last?.rec) res = `<div class="card result" data-sec="res"><img src="${thumbURL(last.rec)}" data-open="${last.rec.id}" alt=""><div class="ok"><span>已自动保存到 ${MODE[last.rec.mode]} 相册 · ${ENG[last.rec.engine]}</span><button class="lnk" data-open="${last.rec.id}">查看大图</button></div></div>`;

    const secs = (mode === 'duo' ? [['char', 'char'], ['user', 'user'], ['duo', '互动']] : [[mode, '人物']]).concat([['scene', '场景'], ['prompt', '提示词']]);
    if (res) secs.push(['res', '结果']);
    if (!secs.some(([k]) => k === S.gsec)) S.gsec = secs[0][0];
    pg.innerHTML = `
      <div class="hd"><div><h1>生图</h1><div class="hd-sub">${ENG[eng]} · ${esc(S.cfg[eng].model)}</div></div>
      <div class="seg eng" data-seg="engine">${['gpt', 'nai'].map(k => `<button class="${eng === k ? 'on' : ''}" data-v="${k}">${ENG[k]}</button>`).join('')}</div></div>
      <div class="seg" data-seg="mode">${['char', 'user', 'duo'].map(k => `<button class="${mode === k ? 'on' : ''}" data-v="${k}">${k === 'duo' ? 'char + user' : MODE[k]}</button>`).join('')}</div>
      ${secTabs('gsec', secs, S.gsec)}
      ${res}
      ${people}
      <div class="card" data-sec="scene">
        <div class="card-t"><b>场景</b></div>
        <textarea class="ta sm" placeholder="${sceneph}" data-f="scene">${esc(m.scene)}</textarea>
      </div>
      <div class="card" data-sec="prompt">
        <div class="card-t"><b>提示词 <span class="tag">${ENG[eng]}</span></b><button class="lnk" data-act="pickPreset">从预设添加</button></div>
        <div class="lbl">正面提示词</div>
        <textarea class="ta" placeholder="${eng === 'gpt' ? '画风、细节、镜头…（GPT 用自然语言）' : 'masterpiece, best quality, …（NAI 用 tag）'}" data-f="pos">${esc(d.pos)}</textarea>
        <div class="lbl">负面提示词</div>
        <textarea class="ta sm" placeholder="${eng === 'gpt' ? '不想出现的东西（会写成「避免…」发给 GPT）' : 'lowres, bad anatomy, …'}" data-f="neg">${esc(d.neg)}</textarea>
        <div class="pact"><button data-act="savePreset">存为预设</button><button data-act="clearPrompt">清空提示词</button></div>
      </div>
      <div id="genbar"><button class="gb ${S.busy ? 'busy' : ''}" data-act="${S.busy ? 'cancel' : 'gen'}">${S.busy ? `<span class="spin"></span>生成中 <small id="gen-sec">${Math.round((Date.now() - S.t0) / 1000)}s · 点我取消</small>` : `生成 ${MODE[mode]}`}</button></div>`;
    applySec(pg, S.gsec);
    pg.querySelectorAll('[data-refimg]').forEach(async im => { im.src = await refURL(im.dataset.refimg); });
}

function bindGen() {
    const pg = $('.page[data-page=gen]');
    pg.addEventListener('click', async e => {
        const sb = e.target.closest('[data-seg] button');
        if (sb) {
            const k = sb.closest('[data-seg]').dataset.seg, v = sb.dataset.v;
            if (k === 'engine') { S.engine = v; DB.kvSet('engine', v); }
            else if (k === 'mode') { D().mode = v; saveDraft(); }
            else if (k === 'naiLock') { M().naiLock = v; saveDraft(); }
            else if (k === 'gsec') { S.gsec = v; sb.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === sb)); applySec(pg, v); pg.scrollTop = 0; return; }
            renderGen(); return;
        }
        const op = e.target.closest('[data-open]'); if (op) { openViewer(op.dataset.open); return; }
        const a = e.target.closest('[data-act]'); if (!a) return;
        const act = a.dataset.act, role = a.dataset.role;
        if (act === 'gen') generate();
        else if (act === 'cancel') { S.ctl?.abort(); }
        else if (act === 'unref') { e.preventDefault(); M()[role].refId = null; saveDraft(); renderGen(); }
        else if (act === 'swap') { M().swap = !M().swap; saveDraft(); renderGen(); }
        else if (act === 'pull') {
            const src = D().modes[role][role];
            M()[role] = { ...JSON.parse(JSON.stringify(src)) }; saveDraft(); renderGen(); toast(`已带入单人 ${role} 的参考图和描述`);
        }
        else if (act === 'pickPreset') pickPreset();
        else if (act === 'savePreset') { const d = D(); if (!d.pos.trim() && !d.neg.trim()) return toast('提示词是空的'); editPreset({ engine: S.engine, pos: d.pos, neg: d.neg, cat: '其他', name: '' }); }
        else if (act === 'clearPrompt') { if (await confirmBox(`清空 ${ENG[S.engine]} 的正面和负面提示词？`, '清空')) { D().pos = ''; D().neg = ''; saveDraft(); renderGen(); } }
    });
    pg.addEventListener('input', e => {
        const t = e.target, f = t.dataset.f; if (!f) return;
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
    if (S.busy) { toast('上一张还在生成，别急'); return; }   // 防重复提交
    const eng = override?.engine || S.engine;
    const d = override?.draft || S.draft[eng];
    const mode = d.mode, m = d.modes[mode];
    const blank = slot();
    const char = mode === 'user' ? blank : m.char, user = mode === 'char' ? blank : m.user;
    const people = mode === 'duo' ? [['char', char], ['user', user]] : [[mode, mode === 'char' ? char : user]];
    const hasText = people.some(([, p]) => p.desc.trim()) || m.scene.trim() || d.pos.trim() || (mode === 'duo' && m.interaction.trim());
    if (!hasText) { toast('至少写一点人物描述、场景或提示词'); return; }
    const cfg = { ...S.cfg[eng] };
    if (!cfg.key) { S.last = { engine: eng, error: new GenError(`还没填 ${ENG[eng]} 的 ${eng === 'gpt' ? 'API Key' : 'Token'}`, '去「设置」页填好再来', false) }; if (S.tab === 'gen') renderGen(); return; }

    S.busy = true; S.gsec = 'res'; S.busyEngine = eng; S.ctl = new AbortController(); S.t0 = Date.now();
    S.last = null;
    if (S.tab === 'gen') renderGen();
    const tick = setInterval(() => { const s = $('#gen-sec'); if (s) s.textContent = `${Math.round((Date.now() - S.t0) / 1000)}s · 点我取消`; }, 1000);
    try {
        const blobs = {};
        for (const [role, p] of people) if (p.refId) { const r = await DB.get('refs', p.refId); if (r) blobs[role] = r.blob; }
        const job = {
            mode, scene: m.scene, interaction: mode === 'duo' ? m.interaction : '', swap: !!m.swap,
            pos: d.pos, neg: d.neg,
            char: { ...char, hasRef: !!blobs.char }, user: { ...user, hasRef: !!blobs.user },
        };
        let refsUsed = [];
        if (eng === 'gpt') {
            job.refBlobs = [];
            for (const [role, p] of people) if (p.lock && blobs[role]) { job.refBlobs.push(blobs[role]); refsUsed.push(role); }
        } else {
            const lockRoles = mode === 'duo' ? (m.naiLock === 'none' ? [] : [m.naiLock]) : (people[0][1].lock ? [mode] : []);
            job.naiLock = lockRoles.filter(r => blobs[r]).map(r => ({ role: r, blob: blobs[r], strength: (r === 'char' ? char : user).strength, fidelity: (r === 'char' ? char : user).fidelity }));
            refsUsed = job.naiLock.map(x => x.role);
            if (mode === 'duo' && m.naiLock !== 'none' && !blobs[m.naiLock]) throw new GenError(`选了锁 ${m.naiLock} 的脸，但还没传 ${m.naiLock} 的参考图`, '', false);
        }
        const out = await ENGINES[eng].gen(job, cfg, S.ctl.signal);
        const { thumb, w, h } = await makeThumb(out.blob);
        const rec = {
            id: uid(), time: Date.now(), engine: eng, mode, model: out.model,
            pos: out.finalPos, neg: out.finalNeg, params: out.params, w, h, fav: false,
            input: JSON.parse(JSON.stringify({ mode, pos: d.pos, neg: d.neg, m })),   // 重新生成用
            refs: people.filter(([r, p]) => p.refId).map(([r, p]) => ({ role: r, refId: p.refId, used: refsUsed.includes(r) })),
            blob: out.blob, thumb,
        };
        await DB.put('images', rec);       // 自动保存原图
        S.images.push(stripBlob(rec));
        askPersist();
        S.last = { engine: eng, rec: stripBlob(rec) };
        toast(`已保存到 ${MODE[mode]} 相册`);
    } catch (e) {
        const err = e instanceof GenError ? e : new GenError('生成失败', e?.message || String(e), true);
        S.last = { engine: eng, error: err };
    } finally {
        clearInterval(tick);
        S.busy = false; S.ctl = null;
        if (S.tab === 'gen') renderGen();
        else if (S.tab === 'album') renderAlbum();
    }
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
      <div class="hd"><div><h1>生图预设</h1><div class="hd-sub">${ENG[eng]} 预设 ${presetsOf(eng).length} 个</div></div>
        <div class="row"><button class="rb" data-act="multi">${sel ? '完成' : '组合'}</button><button class="rb dark" data-act="new">新建</button></div></div>
      <div class="seg eng" data-seg="pEngine">${['gpt', 'nai'].map(k => `<button class="${eng === k ? 'on' : ''}" data-v="${k}">${ENG[k]}</button>`).join('')}</div>
      <div class="chips">${['全部', '收藏', ...S.cats[eng]].map(c => `<button class="chip ${S.pCat === c ? 'on' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}<button class="chip" data-act="cats">管理分类</button></div>
      ${list.length ? list.map(p => `
        <div class="card pcard" data-pid="${p.id}">
          <div class="pt">${sel ? `<span class="ck ${sel.has(p.id) ? 'on' : ''}" data-act="sel">✓</span>` : ''}<b>${esc(p.name || '未命名')}</b><span class="tag">${esc(p.cat)}</span><button class="star ${p.fav ? 'on' : ''}" data-act="fav">${p.fav ? '★' : '☆'}</button></div>
          ${p.pos ? `<div class="ptxt"><i>正</i>${esc(p.pos)}</div>` : ''}
          ${p.neg ? `<div class="ptxt neg"><i>负</i>${esc(p.neg)}</div>` : ''}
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
    for (const p of list) { d.pos = appendTxt(d.pos, p.pos, eng); d.neg = appendTxt(d.neg, p.neg, eng); }
    saveDraft();
    S.engine = eng; DB.kvSet('engine', eng);
    go('gen');
    toast(`已追加 ${list.length} 个预设到 ${ENG[eng]} 提示词`);
}

function editPreset(p) {
    const isNew = !p.id;
    const eng = p.engine;
    const cats = S.cats[eng];
    openSheet(isNew ? `新建 ${ENG[eng]} 预设` : '编辑预设', `
      <div class="lbl">名称</div><input class="inp" id="pe-name" value="${esc(p.name || '')}" placeholder="比如：银发红瞳">
      <div class="lbl">分类</div><select class="sel" id="pe-cat">${cats.map(c => `<option ${c === p.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
      <div class="lbl">正面提示词</div><textarea class="ta" id="pe-pos" placeholder="${eng === 'nai' ? 'tag 写法' : '自然语言'}">${esc(p.pos || '')}</textarea>
      <div class="lbl">负面提示词</div><textarea class="ta sm" id="pe-neg">${esc(p.neg || '')}</textarea>
      <div class="hint">这是 ${ENG[eng]} 专用预设，只会出现在 ${ENG[eng]} 里。</div>
      <button class="rb dark" id="pe-ok" style="width:100%;height:46px;margin-top:16px">保存</button>`, sh => {
        sh.querySelector('#pe-ok').onclick = async () => {
            const name = sh.querySelector('#pe-name').value.trim(), pos = sh.querySelector('#pe-pos').value.trim(), neg = sh.querySelector('#pe-neg').value.trim();
            if (!pos && !neg) return toast('正面和负面至少填一个');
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
    if (!list.length) return toast(`还没有 ${ENG[eng]} 预设，去「生图预设」新建`);
    openSheet(`添加 ${ENG[eng]} 预设`, list.map(p => `<div class="opt" data-pp="${p.id}"><div class="ot"><b>${p.fav ? '★ ' : ''}${esc(p.name)} <span class="tag">${esc(p.cat)}</span></b><small>${esc(p.pos || '')}${p.neg ? ' ｜负：' + esc(p.neg) : ''}</small></div><button class="rb dark">追加</button></div>`).join('') + '<div class="hint">追加到当前提示词后面，不会覆盖已有内容。</div>', sh => {
        sh.querySelector('.sh-b').onclick = e => {
            const o = e.target.closest('[data-pp]'); if (!o) return;
            const p = S.presets.find(x => x.id === o.dataset.pp);
            const d = S.draft[eng]; d.pos = appendTxt(d.pos, p.pos, eng); d.neg = appendTxt(d.neg, p.neg, eng); saveDraft();
            toast(`已追加「${p.name}」`); renderGen();
            o.querySelector('button').textContent = '已追加';
        };
    });
}

/* =================================================================
   相册页
   ================================================================= */
function renderAlbum() {
    const pg = $('.page[data-page=album]');
    const count = k => S.images.filter(i => i.mode === k).length;
    let list = S.images.filter(i => i.mode === S.aMode);
    if (S.aSrc === 'gpt' || S.aSrc === 'nai') list = list.filter(i => i.engine === S.aSrc);
    if (S.aSrc === 'fav') list = list.filter(i => i.fav);
    list.sort((a, b) => b.time - a.time);
    pg.innerHTML = `
      <div class="hd"><div><h1>我的相册</h1><div class="hd-sub">共 ${S.images.length} 张 · 生成后自动保存</div></div></div>
      <div class="seg" data-seg="aMode">${['char', 'user', 'duo'].map(k => `<button class="${S.aMode === k ? 'on' : ''}" data-v="${k}">${k === 'duo' ? '双人' : MODE[k]} ${count(k)}</button>`).join('')}</div>
      <div class="chips">${[['all', '全部'], ['gpt', 'gpt'], ['nai', 'nai'], ['fav', '收藏']].map(([k, n]) => `<button class="chip ${S.aSrc === k ? 'on' : ''}" data-src="${k}">${n}</button>`).join('')}</div>
      ${list.length ? `<div class="agrid">${list.map(i => `<div class="ait" data-open="${i.id}"><img src="${thumbURL(i)}" alt="" loading="lazy"><span class="bd">${ENG[i.engine]}</span>${i.fav ? '<span class="fv">★</span>' : ''}</div>`).join('')}</div>` : '<div class="empty">这里还没有图片<br>生成的图会自动按 char / user / 双人 分好</div>'}`;
}
function bindAlbum() {
    const pg = $('.page[data-page=album]');
    pg.addEventListener('click', e => {
        const sb = e.target.closest('[data-seg] button'); if (sb) { S.aMode = sb.dataset.v; renderAlbum(); return; }
        const c = e.target.closest('[data-src]'); if (c) { S.aSrc = c.dataset.src; renderAlbum(); return; }
        const o = e.target.closest('[data-open]'); if (o) openViewer(o.dataset.open);
    });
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
    const ppl = rec.mode === 'duo' ? `char  ${desc('char')}\nuser  ${desc('user')}${m.interaction ? '\n互动 ' + m.interaction : ''}` : desc(rec.mode);
    v.innerHTML = `
      <div class="vw-h"><button class="xbtn" data-vx>✕</button><b style="font-size:15px">${MODE[rec.mode]} · ${ENG[rec.engine]}</b><span style="width:34px"></span></div>
      <div class="vw-b">
        <img class="vw-img" src="${viewerURL}" alt="">
        <div class="meta">
          <div class="mr"><span>时间</span><div>${fmtTime(rec.time)}</div></div>
          <div class="mr"><span>来源</span><div>${ENG[rec.engine]} · ${MODE[rec.mode]} 相册</div></div>
          <div class="mr"><span>模型</span><div>${esc(rec.model)}</div></div>
          <div class="mr"><span>尺寸</span><div>${rec.w} × ${rec.h}</div></div>
          <div class="mr"><span>人物</span><div>${esc(ppl)}</div></div>
          ${m.scene ? `<div class="mr"><span>场景</span><div>${esc(m.scene)}</div></div>` : ''}
          <div class="mr"><span>正面</span><div>${esc(rec.pos)}</div></div>
          <div class="mr"><span>负面</span><div>${esc(rec.neg || '（无）')}</div></div>
          <div class="mr"><span>参考图</span><div class="refs">${(rec.refs || []).length ? rec.refs.map(r => `<div style="text-align:center;font-size:11px;color:#8a8a8f"><img data-refimg="${r.refId}" alt=""><br>${r.role}${r.used ? ' · 锁脸' : ''}</div>`).join('') : '无'}</div></div>
          <details><summary style="color:#8a8a8f">生成参数</summary><pre>${esc(JSON.stringify(rec.params, null, 2))}</pre></details>
          <div class="pact" style="margin-top:12px"><button data-vc="pos">复制正面</button><button data-vc="neg">复制负面</button></div>
        </div>
      </div>
      <div class="vw-f">
        <button data-va="dl"><i>↓</i><span>下载</span></button>
        <button data-va="fav" class="${rec.fav ? 'on' : ''}"><i>${rec.fav ? '★' : '☆'}</i><span>${rec.fav ? '已收藏' : '收藏'}</span></button>
        <button data-va="regen"><i>↻</i><span>重新生成</span></button>
        <button data-va="del" class="dng"><i>✕</i><span>删除</span></button>
      </div>`;
    v.hidden = false;
    v.querySelectorAll('[data-refimg]').forEach(async im => { im.src = await refURL(im.dataset.refimg) || ''; });
    v.onclick = async e => {
        if (e.target.closest('[data-vx]')) { closeViewer(); return; }
        const c = e.target.closest('[data-vc]');
        if (c) { try { await navigator.clipboard.writeText(rec[c.dataset.vc] || ''); toast('已复制'); } catch (er) { toast('复制失败，长按文字手动复制'); } return; }
        const b = e.target.closest('[data-va]'); if (!b) return;
        const a = b.dataset.va;
        if (a === 'dl') {
            const ext = (rec.blob.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
            const d = new Date(rec.time), p = n => String(n).padStart(2, '0');
            const aEl = document.createElement('a'); aEl.href = viewerURL; aEl.download = `${rec.engine}_${rec.mode}_${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.${ext}`;
            document.body.appendChild(aEl); aEl.click(); aEl.remove(); toast('已开始下载原图');
        } else if (a === 'fav') {
            rec.fav = !rec.fav; await DB.put('images', rec);
            const li = S.images.find(x => x.id === rec.id); if (li) li.fav = rec.fav;
            b.classList.toggle('on', rec.fav); b.innerHTML = `<i>${rec.fav ? '★' : '☆'}</i><span>${rec.fav ? '已收藏' : '收藏'}</span>`;
            if (S.tab === 'album') renderAlbum();
        } else if (a === 'regen') {
            if (S.busy) return toast('上一张还在生成，别急');
            if (!rec.input) return toast('这张图没有保存输入，无法重新生成');
            // 用当时的输入再生成一次（用该引擎当前的接口设置），不改动你现在正在写的提示词
            const snap = JSON.parse(JSON.stringify(rec.input));
            S.engine = rec.engine; DB.kvSet('engine', rec.engine);
            closeViewer(); go('gen');
            generate({ engine: rec.engine, draft: { mode: snap.mode, pos: snap.pos, neg: snap.neg, modes: { [snap.mode]: snap.m } } });
        } else if (a === 'del') {
            if (!(await confirmBox('删除这张图？删除后找不回来。', '删除'))) return;
            await DB.del('images', rec.id);
            S.images = S.images.filter(x => x.id !== rec.id);
            if (urlCache.has('t' + rec.id)) { URL.revokeObjectURL(urlCache.get('t' + rec.id)); urlCache.delete('t' + rec.id); }
            if (S.last?.rec?.id === rec.id) S.last = null;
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
async function renderSet() {
    const pg = $('.page[data-page=set]');
    const g = S.cfg.gpt, n = S.cfg.nai;
    pg.innerHTML = `
      <div class="hd"><div><h1>设置</h1><div class="hd-sub">GPT 和 NAI 分开设置，互不影响</div></div></div>
      ${secTabs('ssec', [['gpt', 'GPT'], ['nai', 'NAI'], ['store', '存储']], S.ssec || 'gpt')}
      <div class="card" data-sec="gpt">
        <div class="card-t"><b><span class="tag dark">gpt</span><span class="tag">生图</span></b><button class="lnk" data-test="gpt">测试连接</button></div>
        ${fld('gpt', 'base', '接口地址（官方或中转，到 /v1 为止）')}
        <div class="lbl">API Key <button class="lnk" data-eye="gpt">显示</button></div><input class="inp" data-c="gpt.key" type="password" value="${esc(g.key)}" autocomplete="off">
        <div class="lbl">模型 <button class="lnk" data-pull="gpt">拉取模型</button></div><input class="inp" data-c="gpt.model" type="text" value="${esc(g.model)}" list="gpt-models"><datalist id="gpt-models"><option>gpt-image-1</option><option>gpt-image-1-mini</option><option>dall-e-3</option></datalist>
        ${selF('gpt', 'mode', '调用方式', [['images', '图片接口 /images（官方）'], ['chat', '对话接口 /chat/completions（部分中转）']])}
        <div class="grid2"><div>${selF('gpt', 'size', '尺寸', GPT_SIZES)}</div><div>${selF('gpt', 'quality', '质量', GPT_QUALITY)}</div></div>
        <div class="grid2"><div>${selF('gpt', 'background', '背景', [['auto', '自动'], ['opaque', '不透明'], ['transparent', '透明']])}</div><div>${fld('gpt', 'timeout', '超时（秒）', 'number', 'min="30" max="900"')}</div></div>
        <div class="hint" data-tres="gpt"></div>
      </div>
      <div class="card" data-sec="nai">
        <div class="card-t"><b><span class="tag dark">nai</span><span class="tag">生图</span></b><button class="lnk" data-test="nai">测试连接</button></div>
        ${fld('nai', 'base', '接口地址')}
        <div class="lbl">Token <button class="lnk" data-eye="nai">显示</button></div><input class="inp" data-c="nai.key" type="password" value="${esc(n.key)}" autocomplete="off">
        <div class="lbl">模型 <button class="lnk" data-pull="nai">拉取模型</button></div><input class="inp" data-c="nai.model" type="text" value="${esc(n.model)}" list="nai-models"><datalist id="nai-models">${NAI_MODELS.map(m => `<option>${m}</option>`).join('')}</datalist>
        <div class="lbl">尺寸</div><select class="sel" data-nsize>${NAI_SIZES.map(([w, h, t]) => `<option value="${w}x${h}" ${+n.width === w && +n.height === h ? 'selected' : ''}>${t}</option>`).join('')}${NAI_SIZES.some(([w, h]) => +n.width === w && +n.height === h) ? '' : `<option selected>${n.width}x${n.height}</option>`}</select>
        <div class="grid2"><div>${fld('nai', 'steps', '步数', 'number', 'min="1" max="50"')}</div><div>${fld('nai', 'scale', '提示词相关性 CFG', 'number', 'step="0.1" min="0" max="10"')}</div></div>
        <div class="grid2"><div>${selF('nai', 'sampler', '采样器', NAI_SAMPLERS)}</div><div>${selF('nai', 'noise', '噪声计划', NAI_NOISE)}</div></div>
        <div class="grid2"><div>${fld('nai', 'cfg_rescale', 'CFG 重缩放', 'number', 'step="0.02" min="0" max="1"')}</div><div>${fld('nai', 'seed', '种子（空=随机）', 'number')}</div></div>
        <div class="grid2"><div>${selF('nai', 'ucPreset', '负面预设', [[0, '重度'], [1, '轻度'], [2, '人物'], [3, '无']])}</div><div>${selF('nai', 'refType', '锁脸参考类型', [['character', '只取人物'], ['character&style', '人物 + 画风']])}</div></div>
        <div class="line" style="margin-top:10px"><span>自动加质量词</span><label class="sw"><input type="checkbox" data-c="nai.qualityToggle" ${n.qualityToggle ? 'checked' : ''}><i></i></label></div>
        ${fld('nai', 'timeout', '超时（秒）', 'number', 'min="30" max="900"')}
        <div class="hint">锁脸（Precise Reference）需要 4.5 模型，每张参考图官方额外扣 5 点。</div>
        <div class="hint" data-tres="nai"></div>
      </div>
      <div class="card" data-sec="store">
        <div class="card-t"><b>存储</b><button class="lnk" data-act="persist">申请永久保存</button></div>
        <div id="st-info" class="hint">读取中…</div>
      </div>`;
    applySec(pg, S.ssec || 'gpt');
    const si = await storageInfo();
    const mb = x => (x / 1048576).toFixed(1) + ' MB';
    const box = $('#st-info'); if (box) box.innerHTML = `图片保存在这个浏览器的本地数据库（IndexedDB）里，刷新、关闭再打开都还在。<br>已存 ${S.images.length} 张图、${S.presets.length} 个预设，占用 ${mb(si.usage)}${si.quota ? ' / 可用 ' + mb(si.quota) : ''}。<br>永久保存：${si.persisted ? '已开启（浏览器不会自动清理）' : '未开启（空间紧张时浏览器可能清理，建议点右上角申请）'}<br>注意：清除浏览器的网站数据会把图片一起删掉，重要的图请下载。`;
}
function bindSet() {
    const pg = $('.page[data-page=set]');
    pg.addEventListener('click', e => {
        const sb = e.target.closest('[data-seg=ssec] button'); if (!sb) return;
        S.ssec = sb.dataset.v; sb.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === sb)); applySec(pg, S.ssec); pg.scrollTop = 0;
    });
    pg.addEventListener('change', e => {
        const t = e.target;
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
            if (tb.dataset.busy) return; tb.dataset.busy = 1; out.textContent = '测试中…'; out.className = 'hint';
            try { out.textContent = '✓ ' + await ENGINES[eng].test(S.cfg[eng]); }
            catch (er) { out.textContent = '✗ ' + er.message + (er.detail ? '：' + er.detail : ''); out.className = 'hint warn'; }
            delete tb.dataset.busy; return;
        }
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
    const draw = q => list.filter(m => !q || m.toLowerCase().includes(q.toLowerCase())).map(m => `<div class="opt" data-mpick="${esc(m)}"><div class="ot"><b>${esc(m)}</b>${IMG_RE.test(m) ? '<small>生图</small>' : ''}</div><span class="lnk" style="color:#1d1d1f">${m === cur ? '当前' : ''}</span></div>`).join('') || '<div class="empty">没有匹配的模型</div>';
    openSheet(`${ENG[eng]} 模型 · ${list.length} 个`, `${note ? `<div class="hint" style="margin:0 0 10px">${note}</div>` : ''}<input class="inp" id="m-q" placeholder="搜索模型"><div id="m-list" style="margin-top:6px">${draw('')}</div>`, sh => {
        sh.querySelector('#m-q').oninput = e => { sh.querySelector('#m-list').innerHTML = draw(e.target.value.trim()); };
        sh.querySelector('#m-list').onclick = e => {
            const o = e.target.closest('[data-mpick]'); if (!o) return;
            S.cfg[eng].model = o.dataset.mpick; saveCfg(); closeSheet(); toast('已选 ' + o.dataset.mpick); renderSet();
        };
    });
}

/* ---------------- 启动 ---------------- */
bindGen(); bindPreset(); bindAlbum(); bindSet();
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#viewer').hidden) closeViewer(); else closeSheet(); } });
window.addEventListener('popstate', () => { if (!$('#viewer').hidden) closeViewer(); });
boot();
window.__studio = { S, DB };
