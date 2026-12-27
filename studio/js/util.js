// 公共工具：网络请求、错误翻译、图片处理
export class GenError extends Error {
    constructor(msg, detail = '', retry = true) { super(msg); this.detail = detail; this.retry = retry; }
}

export async function request(url, opt = {}, timeoutSec = 180, outerSignal) {
    const ctl = new AbortController();
    let timedOut = false;
    const t = setTimeout(() => { timedOut = true; ctl.abort(); }, timeoutSec * 1000);
    const onOuter = () => ctl.abort();
    outerSignal?.addEventListener('abort', onOuter);
    try {
        const r = await fetch(url, { ...opt, signal: ctl.signal });
        if (!r.ok) {
            let body = '';
            try { body = await r.text(); } catch (e) { }
            throw httpError(r.status, body);
        }
        return r;
    } catch (e) {
        if (e instanceof GenError) throw e;
        if (outerSignal?.aborted) throw new GenError('已取消', '', true);
        if (timedOut) throw new GenError(`等了 ${timeoutSec} 秒没有返回，已超时`, '可以在设置里把超时调长，或稍后再试', true);
        throw new GenError('网络请求失败', '连不上接口：检查网络、接口地址是否正确，或这个中转不允许网页直接访问（跨域）。' + (e && e.message ? '\n' + e.message : ''), true);
    } finally {
        clearTimeout(t);
        outerSignal?.removeEventListener('abort', onOuter);
    }
}

export function pickMsg(body) {
    try {
        const j = JSON.parse(body);
        return j.error?.message || j.message || j.error || j.detail || body;
    } catch (e) { return body; }
}

export function httpError(status, body) {
    const m = String(pickMsg(body) || '').slice(0, 400);
    const map = {
        400: '请求参数被拒绝',
        401: 'API Key 不对或已失效',
        402: '余额 / 点数不足',
        403: '没有权限（Key 无权使用这个模型，或内容被拦截）',
        404: '接口地址或模型不存在',
        409: '上一张还在生成，请稍等',
        413: '参考图太大',
        429: '请求太频繁或额度用完，稍后再试',
        500: '服务器出错',
        502: '服务器网关出错',
        503: '服务器繁忙',
        504: '服务器超时',
    };
    const base = map[status] || (status >= 500 ? '服务器出错' : '请求失败');
    return new GenError(`${base}（${status}）`, m, status !== 400 && status !== 401 && status !== 403 && status !== 404);
}

export const blobToDataURL = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
export const blobToB64 = async b => (await blobToDataURL(b)).split(',')[1];
export function b64ToBlob(b64, type = 'image/png') {
    const bin = atob(b64); const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type });
}
export function sniffType(u8) {
    if (u8[0] === 0x89 && u8[1] === 0x50) return 'image/png';
    if (u8[0] === 0xff && u8[1] === 0xd8) return 'image/jpeg';
    if (u8[0] === 0x52 && u8[1] === 0x49 && u8[8] === 0x57) return 'image/webp';
    if (u8[0] === 0x50 && u8[1] === 0x4b) return 'application/zip';
    return '';
}

export function loadImage(blob) {
    return new Promise((res, rej) => {
        const url = URL.createObjectURL(blob);
        const im = new Image();
        im.onload = () => { res({ im, url }); };
        im.onerror = () => { URL.revokeObjectURL(url); rej(new GenError('图片无法解析', '返回的数据不是有效图片', true)); };
        im.src = url;
    });
}

export async function makeThumb(blob, max = 420) {
    const { im, url } = await loadImage(blob);
    const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    const t = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
    return { thumb: t, w: im.naturalWidth, h: im.naturalHeight };
}

// 参考图压缩，上传时用（长边最多 1536）
export async function shrinkImage(blob, max = 1536) {
    const { im, url } = await loadImage(blob);
    const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    return await new Promise(r => c.toBlob(r, 'image/png'));
}

export const fmtTime = t => { const d = new Date(t); const p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const joinTags = (...a) => a.map(x => String(x || '').trim().replace(/^,+|,+$/g, '').trim()).filter(Boolean).join(', ');
