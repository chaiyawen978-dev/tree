// GPT 生图模块（独立：自己的 API、模型、参数、提示词处理）
// 不读取、不发送任何 NAI 专属参数
import { request, GenError, b64ToBlob, blobToDataURL, sniffType } from './util.js';

export const GPT_DEFAULTS = {
    base: 'https://api.openai.com/v1',
    key: '',
    model: 'gpt-image-1',
    mode: 'images',          // images = /images 接口；chat = /chat/completions（部分中转）
    size: '1024x1536',
    quality: 'auto',
    background: 'auto',
    timeout: 240,
};
export const GPT_SIZES = [['1024x1536', '竖 2:3'], ['1536x1024', '横 3:2'], ['1024x1024', '方 1:1'], ['9:16', '手机壁纸 9:16'], ['16:9', '横屏 16:9'], ['3:4', '竖 3:4'], ['4:3', '横 4:3'], ['4:5', '竖 4:5'], ['5:4', '横 5:4'], ['3:5', '竖 3:5'], ['1:2', '长竖图 1:2'], ['2:1', '长横图 2:1'], ['21:9', '电影宽屏 21:9'], ['9:21', '超长竖 9:21'], ['auto', '自动']];
// 接口只出 3 种尺寸：壁纸、横屏这些先按最接近的尺寸出，再从中间裁成准确比例
const GPT_RATIO = { '9:16': ['1024x1536', 9 / 16, 'a vertical 9:16 phone wallpaper'], '16:9': ['1536x1024', 16 / 9, 'a horizontal 16:9 widescreen image'], '3:4': ['1024x1536', 3 / 4, 'a vertical 3:4 image'], '4:3': ['1536x1024', 4 / 3, 'a horizontal 4:3 image'], '4:5': ['1024x1536', 4 / 5, 'a vertical 4:5 image'], '5:4': ['1536x1024', 5 / 4, 'a horizontal 5:4 image'], '3:5': ['1024x1536', 3 / 5, 'a vertical 3:5 image'], '1:2': ['1024x1536', 1 / 2, 'a tall vertical 1:2 image'], '2:1': ['1536x1024', 2 / 1, 'a wide horizontal 2:1 image'], '21:9': ['1536x1024', 21 / 9, 'a cinematic ultra-wide 21:9 image'], '9:21': ['1024x1536', 9 / 21, 'a very tall vertical 9:21 image'] };
async function cropToRatio(blob, ratio) {
    const bmp = await createImageBitmap(blob);
    const w = bmp.width, h = bmp.height;
    let cw = w, ch = Math.round(w / ratio);
    if (ch > h) { ch = h; cw = Math.round(h * ratio); }
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    c.getContext('2d').drawImage(bmp, Math.round((w - cw) / 2), Math.round((h - ch) / 2), cw, ch, 0, 0, cw, ch);
    bmp.close && bmp.close();
    return await new Promise(res => c.toBlob(res, 'image/png'));
}
export const GPT_QUALITY = ['auto', 'low', 'medium', 'high'];

const nm = (p, def) => (p?.name || '').trim() || def;

// 提示词处理：自然语言描述，负面词改写成“避免”句（GPT 没有负面提示词参数）
export function buildGptPrompt(job) {
    const L = [];
    const { mode, char, user, scene, interaction, pos, neg } = job;
    const body = job.frame === 'body', chibi = job.style === 'chibi';
    const refList = [];
    const person = (p, role, def) => {
        const name = nm(p, def);
        const s = [];
        if (p.desc?.trim()) s.push(`${name}: ${p.desc.trim()}`);
        if (p.lock && p.hasRef) {
            refList.push(name);
            const idx = refList.length;
            const how = p.strength >= 0.75 ? 'Match it exactly' : p.strength >= 0.4 ? 'Keep it clearly recognisable' : 'Use it as a loose guide';
            if (body) s.push(`Reference image ${idx} shows ${name} (${role}). Keep ${name}'s body type, skin tone, hair colour and outfit consistent with reference image ${idx}, but do not show the face.`);
            else s.push(`Reference image ${idx} shows ${name} (${role}). Keep ${name}'s face and facial features (face shape, eyes, nose, mouth, skin tone, hairstyle, hair colour) from reference image ${idx}. ${how}. Use reference image ${idx} ONLY for the face: do NOT copy its clothing, pose, hand position, camera angle, background or composition. Take those from the description and scene; if they are not described, give ${name} a new outfit and a new natural pose that differ from the reference.`);
        }
        return s.join(' ');
    };
    if (mode === 'obj') {
        // 美食 / 物品：不画人
        L.push(`An image of: ${(job.subject || '').trim() || 'the subject described below'}.`);
        L.push('Do not include any people, faces or hands unless the description asks for them.');
    } else if (mode === 'duo' && job.char2) {
        // 三人：两个 char + 一个 user
        const c2 = job.char2, a = nm(char, 'CHAR'), a2 = nm(c2, 'CHAR 2'), b = nm(user, 'USER');
        L.push(`An illustration of exactly three people together: ${a} (CHAR), ${a2} (CHAR 2) and ${b} (USER).`);
        L.push(person(char, 'CHAR', 'CHAR'));
        L.push(person(c2, 'CHAR 2', 'CHAR 2'));
        L.push(person(user, 'USER', 'USER'));
        L.push(`${a}, ${a2} and ${b} are three different people. Each one's face comes only from their own description and reference; never blend, average or swap facial features between them.`);
        if (interaction?.trim()) L.push(`Interaction: ${interaction.trim()}`);
    } else if (mode === 'duo') {
        const a = nm(char, 'CHAR'), b = nm(user, 'USER');
        L.push(`An illustration of exactly two people together: ${a} (CHAR) and ${b} (USER).`);
        L.push(person(char, 'CHAR', 'CHAR'));
        L.push(person(user, 'USER', 'USER'));
        L.push(`${a} and ${b} are two different people. Each one's face comes only from their own description and reference; never blend, average or swap facial features between them.`);
        if (interaction?.trim()) L.push(`Interaction: ${interaction.trim()}`);
    } else {
        const p = mode === 'char' ? char : user;
        const role = mode === 'char' ? 'CHAR' : 'USER';
        L.push(`An illustration of one person: ${nm(p, role)}.`);
        L.push(person(p, role, role));
    }
    if (chibi) L.push(mode === 'obj'
        ? 'Art style: cute Q-version (chibi) illustration, rounded simplified shapes, soft colours, kawaii.'
        : 'Art style: Q-version chibi, super-deformed proportions about 2 to 3 heads tall, big head, small rounded body, short limbs, cute simplified features. Keep each person recognisable.');
    if (body && mode !== 'obj') L.push('Framing: show only the body; the face must not be visible. Crop the head out of frame at the lips or neck (or turn the face away). Never draw eyes.');
    if (scene?.trim()) L.push(`Scene: ${scene.trim()}`);
    if (pos?.trim()) L.push(`Details: ${pos.trim()}`);
    if (neg?.trim()) L.push(`Avoid: ${neg.trim()}`);
    return L.filter(Boolean).join('\n');
}

function trimBase(b) { return String(b || '').trim().replace(/\/+$/, ''); }

export async function readImageResponse(j, signal, timeout) {
    const d = j?.data?.[0];
    if (d?.b64_json) return b64ToBlob(d.b64_json, 'image/png');
    if (d?.url) return fetchUrl(d.url, signal, timeout);
    throw new GenError('接口没有返回图片', JSON.stringify(j).slice(0, 300), true);
}
async function fetchUrl(u, signal, timeout) {
    if (u.startsWith('data:')) { const [h, b] = u.split(','); return b64ToBlob(b, h.slice(5).split(';')[0] || 'image/png'); }
    const r = await request(u, {}, timeout, signal).catch(e => { throw new GenError('图片地址下载失败', '接口返回了图片链接，但这个链接不允许网页直接下载：' + u, true); });
    return await r.blob();
}
// chat 接口返回：markdown 图片 / data url / images 数组 / b64 字段
export async function readChatResponse(j, signal, timeout) {
    const msg = j?.choices?.[0]?.message || {};
    const imgs = msg.images || [];
    for (const it of imgs) { const u = it?.image_url?.url || it?.url; if (u) return fetchUrl(u, signal, timeout); }
    let c = msg.content;
    if (Array.isArray(c)) {
        for (const part of c) {
            const u = part?.image_url?.url || (part?.type === 'image' && (part.url || (part.b64_json && 'data:image/png;base64,' + part.b64_json)));
            if (u) return fetchUrl(u, signal, timeout);
        }
        c = c.map(p => p.text || '').join('\n');
    }
    c = String(c || '');
    const m = c.match(/!\[[^\]]*\]\((data:image\/[^)]+|https?:\/\/[^)\s]+)\)/) || c.match(/(data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+)/) || c.match(/(https?:\/\/\S+\.(?:png|jpe?g|webp)(?:\?\S*)?)/i);
    if (m) return fetchUrl(m[1], signal, timeout);
    throw new GenError('模型回了文字，没有图片', c.slice(0, 300) || JSON.stringify(j).slice(0, 300), true);
}

export async function gptGenerate(job, cfg, signal) {
    if (!cfg.key) throw new GenError('还没填 GPT 的 API Key', '去「设置 → GPT 生图」填好再来', false);
    const base = trimBase(cfg.base);
    if (!base) throw new GenError('还没填 GPT 接口地址', '', false);
    const RT = GPT_RATIO[cfg.size];
    const label = cfg.size;
    if (RT) cfg = { ...cfg, size: RT[0] };
    let prompt = buildGptPrompt(job);
    if (RT) prompt += `\nComposition: this will be cropped to ${RT[2]}; keep the subject and anything important inside the central area, with nothing important near the edges that get cut.`;
    const refs = job.refBlobs || []; // 顺序与 prompt 里的 reference image 1/2 对应
    const H = { Authorization: 'Bearer ' + cfg.key };
    const params = { model: cfg.model, mode: cfg.mode, size: label, quality: cfg.quality, background: cfg.background, refs: refs.length };
    let blob;
    if (cfg.mode === 'chat') {
        const content = [{ type: 'text', text: prompt + `\n\nGenerate the image now. Size: ${cfg.size}.` }];
        for (const b of refs) content.push({ type: 'image_url', image_url: { url: await blobToDataURL(b) } });
        const r = await request(base + '/chat/completions', {
            method: 'POST', headers: { ...H, 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: cfg.model, messages: [{ role: 'user', content }], stream: false }),
        }, cfg.timeout, signal);
        blob = await readChatResponse(await r.json(), signal, cfg.timeout);
    } else if (refs.length) {
        const fd = new FormData();
        fd.append('model', cfg.model);
        fd.append('prompt', prompt);
        refs.forEach((b, i) => fd.append(refs.length > 1 ? 'image[]' : 'image', b, `ref${i + 1}.png`));
        if (cfg.size && cfg.size !== 'auto') fd.append('size', cfg.size);
        if (cfg.quality && cfg.quality !== 'auto') fd.append('quality', cfg.quality);
        if (cfg.background && cfg.background !== 'auto') fd.append('background', cfg.background);
        fd.append('n', '1');
        const r = await request(base + '/images/edits', { method: 'POST', headers: H, body: fd }, cfg.timeout, signal);
        blob = await readImageResponse(await r.json(), signal, cfg.timeout);
    } else {
        const body = { model: cfg.model, prompt, n: 1 };
        if (cfg.size && cfg.size !== 'auto') body.size = cfg.size;
        if (cfg.quality && cfg.quality !== 'auto') body.quality = cfg.quality;
        if (cfg.background && cfg.background !== 'auto') body.background = cfg.background;
        const r = await request(base + '/images/generations', { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, cfg.timeout, signal);
        blob = await readImageResponse(await r.json(), signal, cfg.timeout);
    }
    const head = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
    const type = sniffType(head);
    if (!type.startsWith('image/')) throw new GenError('返回的不是图片', '', true);
    if (blob.type !== type) blob = new Blob([blob], { type });
    if (RT) { try { const cb = await cropToRatio(blob, RT[1]); if (cb) blob = cb; } catch (e) { } }
    return { blob, finalPos: prompt, finalNeg: job.neg || '', model: cfg.model, params };
}

export async function gptListModels(cfg) {
    if (!cfg.key) throw new GenError('还没填 API Key', '', false);
    const r = await request(trimBase(cfg.base) + '/models', { headers: { Authorization: 'Bearer ' + cfg.key } }, 25);
    const j = await r.json().catch(() => ({}));
    const ids = (j.data || j.models || []).map(x => typeof x === 'string' ? x : (x.id || x.name)).filter(Boolean);
    if (!ids.length) throw new GenError('接口没有返回模型列表', '', true);
    return [...new Set(ids)];
}

export async function gptTest(cfg) {
    if (!cfg.key) throw new GenError('还没填 API Key', '', false);
    const base = trimBase(cfg.base);
    if (!/^https?:\/\//.test(base)) throw new GenError('接口地址要以 http:// 或 https:// 开头', base, false);
    const H = { Authorization: 'Bearer ' + cfg.key };
    // 1. 先试 /models（官方和大部分中转都有）
    let firstErr;
    try {
        const r = await request(base + '/models', { headers: H }, 20);
        const j = await r.json().catch(() => ({}));
        const ids = (j.data || j.models || []).map(x => typeof x === 'string' ? x : (x.id || x.name)).filter(Boolean);
        return ids.length ? `连接正常，Key 有效，有 ${ids.length} 个模型${ids.includes(cfg.model) ? '，包含 ' + cfg.model : '，列表里没看到 ' + cfg.model + '（中转可能不列，直接生成试试）'}` : '连接正常，Key 有效';
    } catch (e) { firstErr = e; if (/（401）/.test(e.message)) throw new GenError('API Key 不对或已失效（401）', e.detail, false); }
    // 2. 有的中转不开放 /models：发一个空的生图请求，参数不全会回 400，不会出图也不扣费
    const path = cfg.mode === 'chat' ? '/chat/completions' : '/images/generations';
    try {
        await request(base + path, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: cfg.model }) }, 20);
        return `连接正常（${path} 能用）`;
    } catch (e) {
        if (/（400）|（422）/.test(e.message)) return `连接正常，Key 有效（${path} 能用，/models 没开放）`;
        if (/（401）/.test(e.message)) throw new GenError('API Key 不对或已失效（401）', e.detail, false);
        if (/（404）/.test(e.message)) throw new GenError('地址不对：找不到接口（404）', '地址一般到 /v1 为止，比如 https://xxx.com/v1。\n' + (e.detail || ''), false);
        if (/网络请求失败/.test(e.message)) throw new GenError('连不上这个地址', '可能是：地址写错、网络不通，或这个中转不允许网页直接访问（跨域）。跨域的话只能换中转或让中转开启 CORS。', true);
        throw e;
    }
}
