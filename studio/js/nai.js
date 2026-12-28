// NAI 生图模块（独立：自己的 API、模型、参数、提示词处理）
// 提示词按 tag 处理，双人走 V4 多角色（char_captions），锁脸走 Precise Reference
import { request, GenError, blobToB64, loadImage, sniffType, joinTags } from './util.js';
import { readImageResponse, readChatResponse, gptTest } from './gpt.js?v=9';

export const NAI_DEFAULTS = {
    base: 'https://image.novelai.net',
    key: '',
    model: 'nai-diffusion-4-5-full',
    width: 832, height: 1216,
    steps: 28, scale: 5, cfg_rescale: 0,
    sampler: 'k_euler_ancestral',
    noise: 'karras',
    seed: '',               // 空 = 随机
    ucPreset: 0,
    qualityToggle: true,
    refType: 'character',   // character / character&style
    fmt: 'auto',            // auto / native（NAI 原生 /ai/generate-image）/ openai（中转 /v1/images/generations）/ chat（中转 /v1/chat/completions）
    timeout: 240,
};
export const NAI_MODELS = ['nai-diffusion-4-5-full', 'nai-diffusion-4-5-curated', 'nai-diffusion-4-full', 'nai-diffusion-4-curated-preview', 'nai-diffusion-3', 'nai-diffusion-furry-3'];
export const NAI_SAMPLERS = ['k_euler_ancestral', 'k_euler', 'k_dpmpp_2s_ancestral', 'k_dpmpp_2m_sde', 'k_dpmpp_2m', 'k_dpmpp_sde'];
export const NAI_NOISE = ['karras', 'exponential', 'polyexponential', 'native'];
export const NAI_SIZES = [[832, 1216, '竖 832×1216'], [1216, 832, '横 1216×832'], [1024, 1024, '方 1024×1024'], [1024, 1536, '大竖 1024×1536'], [1536, 1024, '大横 1536×1024'], [768, 1344, '手机壁纸 9:16 768×1344'], [640, 1408, '全面屏壁纸 9:20 640×1408'], [1344, 768, '横屏 16:9 1344×768'], [896, 1152, '竖 3:4 896×1152'], [1152, 896, '横 4:3 1152×896']];

const isV4 = m => /diffusion-4|diffusion-5/.test(m);
const supportsRef = m => /4-5|diffusion-5/.test(m);

// 参考图：NAI 只收 1024×1536 / 1536×1024 / 1472×1472 的 PNG，按比例缩放后补黑边
export async function prepRef(blob) {
    const { im, url } = await loadImage(blob);
    const w = im.naturalWidth, h = im.naturalHeight, r = w / h;
    const [W, H] = r < 0.8 ? [1024, 1536] : r > 1.25 ? [1536, 1024] : [1472, 1472];
    const k = Math.min(W / w, H / h);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const dw = Math.round(w * k), dh = Math.round(h * k);
    g.drawImage(im, Math.round((W - dw) / 2), Math.round((H - dh) / 2), dw, dh);
    URL.revokeObjectURL(url);
    const out = await new Promise(res => c.toBlob(res, 'image/png'));
    return blobToB64(out);
}

// 提示词处理：tag 拼接；双人时每人一段 char_caption，场景/互动/正面词进 base_caption
export function buildNaiPrompt(job) {
    const { mode, char, user, scene, interaction, pos, neg, swap } = job;
    const chars = [];
    const body = job.frame === 'body' && mode !== 'obj', chibi = job.style === 'chibi';
    if (mode === 'obj') {
        // 美食 / 物品：没有角色段，主体直接进 base
    } else if (mode === 'duo') {
        const three = !!job.char2;
        const L = { x: three ? 0.2 : 0.3, y: 0.5 }, R = { x: three ? 0.8 : 0.7, y: 0.5 };
        chars.push({ role: 'char', caption: joinTags(char.desc), center: swap ? R : L });
        if (three) chars.push({ role: 'char2', caption: joinTags(job.char2.desc), center: { x: 0.5, y: 0.5 } });
        chars.push({ role: 'user', caption: joinTags(user.desc), center: swap ? L : R });
    } else {
        const p = mode === 'char' ? char : user;
        chars.push({ role: mode, caption: joinTags(p.desc), center: { x: 0.5, y: 0.5 } });
    }
    const base = joinTags(
        chibi ? 'chibi, super deformed' : '',
        mode === 'obj' ? joinTags('no humans', job.subject) : '',
        body ? 'head out of frame, faceless, body focus' : '',
        pos, mode === 'duo' ? interaction : '', scene);
    const flat = joinTags(base, ...chars.map(c => c.caption)); // 给 V3 / 记录用
    return { base, chars, flat, neg: joinTags(body ? 'face, eyes' : '', mode === 'obj' ? '1girl, 1boy, person' : '', neg) };
}

async function unzipFirst(buf) {
    const u = new Uint8Array(buf), dv = new DataView(buf);
    let eocd = -1;
    for (let i = u.length - 22; i >= Math.max(0, u.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new GenError('返回的压缩包损坏', '', true);
    const cd = dv.getUint32(eocd + 16, true);
    if (dv.getUint32(cd, true) !== 0x02014b50) throw new GenError('返回的压缩包损坏', '', true);
    const method = dv.getUint16(cd + 10, true), csize = dv.getUint32(cd + 20, true), lho = dv.getUint32(cd + 42, true);
    const nlen = dv.getUint16(lho + 26, true), xlen = dv.getUint16(lho + 28, true);
    const data = u.slice(lho + 30 + nlen + xlen, lho + 30 + nlen + xlen + csize);
    if (method === 0) return data;
    if (method === 8) {
        if (typeof DecompressionStream === 'undefined') throw new GenError('浏览器太旧，解不开 NAI 返回的压缩包', '请更新浏览器', false);
        const s = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        return new Uint8Array(await new Response(s).arrayBuffer());
    }
    throw new GenError('不支持的压缩格式', String(method), false);
}

// 接口格式：auto 时地址以 /v1 结尾就当 OpenAI 兼容中转
export const naiFmt = cfg => cfg.fmt && cfg.fmt !== 'auto' ? cfg.fmt : (/\/v1\/?$/.test(String(cfg.base || '').trim()) ? 'openai' : 'native');

// 中转（OpenAI 兼容格式）：/v1/images/generations 或 /v1/chat/completions
async function naiCompat(job, cfg, signal) {
    const base = String(cfg.base || '').trim().replace(/\/+$/, '');
    const P = buildNaiPrompt(job);
    const prompt = joinTags(P.base, ...P.chars.map(c => c.caption)) || P.flat;
    const H = { Authorization: 'Bearer ' + cfg.key, 'Content-Type': 'application/json' };
    const seed = String(cfg.seed).trim() === '' ? Math.floor(Math.random() * 4294967295) : (+cfg.seed >>> 0);
    const size = `${cfg.width}x${cfg.height}`;
    let blob;
    if (naiFmt(cfg) === 'chat') {
        const r = await request(base + '/chat/completions', { method: 'POST', headers: H, body: JSON.stringify({ model: cfg.model, stream: false, messages: [{ role: 'user', content: prompt + (P.neg ? `\nNegative prompt: ${P.neg}` : '') + `\nSize: ${size}` }] }) }, cfg.timeout, signal);
        blob = await readChatResponse(await r.json(), signal, cfg.timeout);
    } else {
        const body = { model: cfg.model, prompt, negative_prompt: P.neg, n: 1, size, width: +cfg.width, height: +cfg.height, steps: +cfg.steps, scale: +cfg.scale, sampler: cfg.sampler, seed, response_format: 'b64_json' };
        const r = await request(base + '/images/generations', { method: 'POST', headers: H, body: JSON.stringify(body) }, cfg.timeout, signal);
        const ct = r.headers.get('content-type') || '';
        if (/^image\//.test(ct)) blob = await r.blob();
        else blob = await readImageResponse(await r.json(), signal, cfg.timeout);
    }
    const head = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
    const type = sniffType(head);
    if (!type.startsWith('image/')) throw new GenError('返回的不是图片', '', true);
    return { blob: blob.type === type ? blob : new Blob([blob], { type }), finalPos: prompt, finalNeg: P.neg, model: cfg.model, params: { fmt: naiFmt(cfg), size, seed, steps: +cfg.steps, scale: +cfg.scale, note: (job.naiLock || []).length ? '中转格式不支持锁脸参考图，已忽略' : '' } };
}

export async function naiGenerate(job, cfg, signal) {
    if (!cfg.key) throw new GenError('还没填 NAI 的 Token', '去「设置 → NAI 生图」填好再来', false);
    if (naiFmt(cfg) !== 'native') return naiCompat(job, cfg, signal);
    const base = String(cfg.base || '').trim().replace(/\/+$/, '');
    const model = cfg.model;
    const P = buildNaiPrompt(job);
    const seed = String(cfg.seed).trim() === '' ? Math.floor(Math.random() * 4294967295) : (+cfg.seed >>> 0);
    const params = {
        params_version: 3,
        width: +cfg.width, height: +cfg.height,
        scale: +cfg.scale, sampler: cfg.sampler, steps: +cfg.steps, seed,
        n_samples: 1, ucPreset: +cfg.ucPreset, qualityToggle: !!cfg.qualityToggle,
        cfg_rescale: +cfg.cfg_rescale, noise_schedule: cfg.noise,
        sm: false, sm_dyn: false, dynamic_thresholding: false,
        controlnet_strength: 1, legacy: false, add_original_image: true,
        legacy_v3_extend: false, skip_cfg_above_sigma: null,
        deliberate_euler_ancestral_bug: false, prefer_brownian: true,
        negative_prompt: P.neg,
    };
    let input = P.flat;
    if (isV4(model)) {
        input = P.base || P.flat;
        const useCoords = P.chars.length > 1;
        params.use_coords = useCoords;
        params.characterPrompts = P.chars.map(c => ({ prompt: c.caption, uc: '', center: c.center, enabled: true }));
        params.v4_prompt = { caption: { base_caption: P.base, char_captions: P.chars.map(c => ({ char_caption: c.caption, centers: [c.center] })) }, use_coords: useCoords, use_order: true };
        params.v4_negative_prompt = { caption: { base_caption: P.neg, char_captions: P.chars.map(c => ({ char_caption: '', centers: [c.center] })) }, legacy_uc: false };
    }
    // 锁脸：只用被锁定的那个人的参考图（多张角色参考在 NAI 会把脸混在一起，所以双人只允许锁一个）
    const locked = (job.naiLock || []);
    const refInfo = [];
    if (locked.length) {
        if (!supportsRef(model)) throw new GenError(`${model} 不支持锁脸参考`, '换成 nai-diffusion-4-5-full / curated，或关掉锁脸', false);
        params.director_reference_images = [];
        params.director_reference_descriptions = [];
        params.director_reference_strength_values = [];
        params.director_reference_secondary_strength_values = [];
        params.director_reference_information_extracted = [];
        for (const L of locked) {
            params.director_reference_images.push(await prepRef(L.blob));
            params.director_reference_descriptions.push({ caption: { base_caption: cfg.refType || 'character', char_captions: [] }, legacy_uc: false });
            params.director_reference_strength_values.push(+L.strength);
            params.director_reference_secondary_strength_values.push(+(1 - L.fidelity).toFixed(2));
            params.director_reference_information_extracted.push(1);
            refInfo.push({ role: L.role, strength: L.strength, fidelity: L.fidelity });
        }
    }
    const body = { input, model, action: 'generate', parameters: params };
    const r = await request(base + '/ai/generate-image', {
        method: 'POST', headers: { Authorization: 'Bearer ' + cfg.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }, cfg.timeout, signal);
    const buf = await r.arrayBuffer();
    let u8 = new Uint8Array(buf);
    let type = sniffType(u8);
    if (type === 'application/zip') { u8 = await unzipFirst(buf); type = sniffType(u8); }
    else if (!type) { // 部分中转返回 JSON
        try {
            const j = JSON.parse(new TextDecoder().decode(u8));
            const b64 = j.images?.[0] || j.data?.[0]?.b64_json || j.image;
            if (!b64) throw 0;
            const bin = atob(String(b64).replace(/^data:[^,]+,/, '')); u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
            type = sniffType(u8);
        } catch (e) { throw new GenError('NAI 返回的数据看不懂', new TextDecoder().decode(u8.slice(0, 300)), true); }
    }
    if (!type.startsWith('image/')) throw new GenError('返回的不是图片', '', true);
    const recParams = { ...params };
    delete recParams.director_reference_images; // 参考图本身已单独存，不重复塞进记录
    return { blob: new Blob([u8], { type }), finalPos: input + (P.chars.length && isV4(model) ? ' | ' + P.chars.map(c => c.role.toUpperCase() + ': ' + c.caption).join(' | ') : ''), finalNeg: P.neg, model, params: { ...recParams, refs: refInfo } };
}

// NAI 官方没有模型列表接口；中转如果有 /v1/models 或 /models 就拉中转的，拉不到就给官方现有的
export async function naiListModels(cfg) {
    const base = String(cfg.base || '').trim().replace(/\/+$/, '');
    if (!/image\.novelai\.net/.test(base) && cfg.key) {
        for (const path of ['/v1/models', '/models']) {
            try {
                const r = await request(base + path, { headers: { Authorization: 'Bearer ' + cfg.key } }, 15);
                const j = await r.json();
                const ids = (j.data || j.models || []).map(x => typeof x === 'string' ? x : (x.id || x.name)).filter(Boolean);
                if (ids.length) return { list: [...new Set(ids)], from: 'relay' };
            } catch (e) { }
        }
    }
    return { list: NAI_MODELS, from: 'builtin' };
}

export async function naiTest(cfg) {
    if (!cfg.key) throw new GenError('还没填 Token', '', false);
    const base = String(cfg.base || '').trim().replace(/\/+$/, '');
    if (!/^https?:\/\//.test(base)) throw new GenError('接口地址要以 http:// 或 https:// 开头', base, false);
    const f = naiFmt(cfg);
    if (f !== 'native') {   // 中转：和 GPT 一样测 /models 和生图接口
        const r = await gptTest({ ...cfg, mode: f === 'chat' ? 'chat' : 'images' });
        return r + `（按 ${f === 'chat' ? '对话' : 'OpenAI 兼容'}格式）`;
    }
    try {
        await request(base + '/ai/generate-image', { method: 'POST', headers: { Authorization: 'Bearer ' + cfg.key, 'Content-Type': 'application/json' }, body: '{}' }, 20);
        return '连接正常';
    } catch (e) {
        if (/（400）|（422）/.test(e.message)) return '连接正常，Token 有效（NAI 原生格式）';
        if (/（401）/.test(e.message)) throw new GenError('Token 不对或已失效（401）', '去 NovelAI 网页 → 设置 → Account → Get Persistent API Token 复制', false);
        if (/（404）/.test(e.message)) throw new GenError('这个地址没有 NAI 原生接口（404）', '如果是中转，把「接口格式」改成 OpenAI 兼容再测；官方填 https://image.novelai.net', false);
        if (/网络请求失败/.test(e.message)) throw new GenError('连不上这个地址', '可能是地址写错、网络不通，或这个中转不允许网页直接访问（跨域）', true);
        throw e;
    }
}
