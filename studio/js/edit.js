// 改图：GPT 编辑 / NAI 图生图、局部重绘、放大
import { request, GenError, loadImage, blobToB64, blobToDataURL, b64ToBlob, sniffType } from './util.js';
import { readImageResponse, readChatResponse } from './gpt.js?v=6';
import { readZip } from './zip.js';
import { naiFmt } from './nai.js?v=6';

const trim = b => String(b || '').trim().replace(/\/+$/, '');
const toBlob = (c, t = 'image/png') => new Promise(r => c.toBlob(r, t));

// 把原图画成指定尺寸的 PNG
async function drawTo(blob, W, H) {
    const { im, url } = await loadImage(blob);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    c.getContext('2d').drawImage(im, 0, 0, W, H);
    URL.revokeObjectURL(url);
    return toBlob(c);
}
// mask: 一个和原图同比例的 canvas，涂过的地方 alpha>0
function maskTo(mask, W, H, kind) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    if (kind === 'gpt') {          // GPT：透明 = 要改的地方
        g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
        g.globalCompositeOperation = 'destination-out';
        g.drawImage(mask, 0, 0, W, H);
    } else {                       // NAI：白 = 要改的地方
        g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
        const t = document.createElement('canvas'); t.width = W; t.height = H;
        const tg = t.getContext('2d'); tg.drawImage(mask, 0, 0, W, H);
        tg.globalCompositeOperation = 'source-in'; tg.fillStyle = '#fff'; tg.fillRect(0, 0, W, H);
        g.drawImage(t, 0, 0);
    }
    return toBlob(c);
}
async function checkImg(blob) {
    const head = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
    const type = sniffType(head);
    if (!type.startsWith('image/')) throw new GenError('返回的不是图片', '', true);
    return blob.type === type ? blob : new Blob([blob], { type });
}

export async function gptEdit({ blob, w, h, mask, text }, cfg, signal) {
    if (!cfg.key) throw new GenError('还没填 GPT 的 API Key', '去「设置」页填好再来', false);
    const base = trim(cfg.base);
    const prompt = `Edit this image: ${text.trim()}\nKeep everything else exactly the same: the same person, face, hairstyle, body, pose, composition, lighting and art style.${mask ? ' Only change the transparent (masked) area.' : ''}`;
    const H = { Authorization: 'Bearer ' + cfg.key };
    let out;
    if (cfg.mode === 'chat') {
        const r = await request(base + '/chat/completions', {
            method: 'POST', headers: { ...H, 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: cfg.model, stream: false, messages: [{ role: 'user', content: [{ type: 'text', text: prompt + '\n\nReturn the edited image.' }, { type: 'image_url', image_url: { url: await blobToDataURL(blob) } }] }] }),
        }, cfg.timeout, signal);
        out = await readChatResponse(await r.json(), signal, cfg.timeout);
    } else {
        const r0 = w / h;
        const size = r0 > 1.2 ? '1536x1024' : r0 < 0.83 ? '1024x1536' : '1024x1024';
        const [W, Hh] = size.split('x').map(Number);
        const fd = new FormData();
        fd.append('model', cfg.model);
        fd.append('prompt', prompt);
        fd.append('image', await drawTo(blob, W, Hh), 'image.png');
        if (mask) fd.append('mask', await maskTo(mask, W, Hh, 'gpt'), 'mask.png');
        fd.append('size', size);
        if (cfg.quality && cfg.quality !== 'auto') fd.append('quality', cfg.quality);
        fd.append('n', '1');
        const r = await request(base + '/images/edits', { method: 'POST', headers: H, body: fd }, cfg.timeout, signal);
        out = await readImageResponse(await r.json(), signal, cfg.timeout);
    }
    return { blob: await checkImg(out), prompt, model: cfg.model, params: { action: mask ? 'edit+mask' : 'edit', mode: cfg.mode } };
}

// NAI 尺寸：面积不超过 1024×1024（Opus 免费档），边长取 64 的倍数
function naiSize(w, h) {
    const k = Math.min(1, Math.sqrt(1048576 / (w * h)));
    return [Math.max(64, Math.round(w * k / 64) * 64), Math.max(64, Math.round(h * k / 64) * 64)];
}
async function naiImage(buf) {
    let u8 = new Uint8Array(buf);
    let type = sniffType(u8);
    if (type === 'application/zip') { const f = (await readZip(buf)).find(x => sniffType(x.data).startsWith('image/')); if (!f) throw new GenError('返回的压缩包里没有图片', '', true); u8 = f.data; type = sniffType(u8); }
    else if (!type) {
        try {
            const j = JSON.parse(new TextDecoder().decode(u8));
            const b64 = j.images?.[0] || j.data?.[0]?.b64_json || j.image; if (!b64) throw 0;
            return b64ToBlob(String(b64).replace(/^data:[^,]+,/, ''));
        } catch (e) { throw new GenError('NAI 返回的数据看不懂', new TextDecoder().decode(u8.slice(0, 300)), true); }
    }
    if (!type.startsWith('image/')) throw new GenError('返回的不是图片', '', true);
    return new Blob([u8], { type });
}

export async function naiEdit(job, cfg, signal) {
    const { blob, w, h, mask, text, neg, strength } = job;
    if (!cfg.key) throw new GenError('还没填 NAI 的 Token', '去「设置」页填好再来', false);
    if (naiFmt(cfg) !== 'native') return gptEdit(job, { ...cfg, mode: naiFmt(cfg) === 'chat' ? 'chat' : 'images', quality: 'auto' }, signal);   // 中转按 OpenAI 编辑接口发
    const base = trim(cfg.base);
    const [W, H] = naiSize(w, h);
    const img = await blobToB64(await drawTo(blob, W, H));
    const isV4 = /diffusion-4|diffusion-5/.test(cfg.model);
    let model = cfg.model, action = 'img2img';
    const seed = String(cfg.seed).trim() === '' ? Math.floor(Math.random() * 4294967295) : (+cfg.seed >>> 0);
    const P = {
        params_version: 3, width: W, height: H, scale: +cfg.scale, sampler: cfg.sampler, steps: +cfg.steps, seed,
        n_samples: 1, ucPreset: +cfg.ucPreset, qualityToggle: !!cfg.qualityToggle, cfg_rescale: +cfg.cfg_rescale, noise_schedule: cfg.noise,
        sm: false, sm_dyn: false, dynamic_thresholding: false, legacy: false, legacy_v3_extend: false, prefer_brownian: true,
        negative_prompt: neg || '', image: img, strength: +strength, noise: 0, extra_noise_seed: seed, add_original_image: true,
    };
    if (mask) {
        action = 'infill';
        if (!/inpainting/.test(model)) model = model + '-inpainting';
        P.mask = await blobToB64(await maskTo(mask, W, H, 'nai'));
        P.inpaintImg2ImgStrength = +strength; P.strength = 1;
    }
    if (isV4) {
        P.use_coords = false;
        P.v4_prompt = { caption: { base_caption: text, char_captions: [] }, use_coords: false, use_order: true };
        P.v4_negative_prompt = { caption: { base_caption: neg || '', char_captions: [] }, legacy_uc: false };
    }
    const r = await request(base + '/ai/generate-image', {
        method: 'POST', headers: { Authorization: 'Bearer ' + cfg.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: text, model, action, parameters: P }),
    }, cfg.timeout, signal);
    const out = await naiImage(await r.arrayBuffer());
    const { image, mask: m, ...rec } = P;
    return { blob: out, prompt: text, model, params: { action, ...rec } };
}

// NAI 放大 4 倍（官方接口在 api.novelai.net；中转就用中转地址）
export async function naiUpscale({ blob, w, h }, cfg, signal) {
    if (!cfg.key) throw new GenError('还没填 NAI 的 Token', '', false);
    if (naiFmt(cfg) !== 'native') throw new GenError('中转格式不支持放大', '放大只能用 NAI 原生接口', false);
    if (w * h > 1048576) throw new GenError('这张图已经够大了', 'NAI 放大只收 1024×1024 以内的图', false);
    let base = trim(cfg.base);
    if (/image\.novelai\.net/.test(base)) base = 'https://api.novelai.net';
    const img = await blobToB64(await drawTo(blob, w, h));
    const r = await request(base + '/ai/upscale', {
        method: 'POST', headers: { Authorization: 'Bearer ' + cfg.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: img, width: w, height: h, scale: 4 }),
    }, cfg.timeout, signal);
    return { blob: await naiImage(await r.arrayBuffer()), prompt: '', model: 'upscale', params: { action: 'upscale', scale: 4 } };
}
