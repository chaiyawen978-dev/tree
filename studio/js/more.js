// Pictoria 常用功能：出图提示音、生成时不息屏、失败自动重试的等待
// 提示音和「悬浮出字」插件里的是同一套：全部用代码合成，不用下载声音文件；也可以上传自己的

let actx = null;
const AC = () => { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; };

// 一个音：频率 f、开始 d 秒、长 len 秒、形状 type、音量 g、可以滑音到 f2
function tone(vol, f, d, len, type, g, f2) {
    const a = AC(), t = a.currentTime + d, o = a.createOscillator(), v = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len * 0.6);
    const peak = Math.max(0.0002, (g || 0.25) * vol);
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(peak, t + 0.012); v.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(v); v.connect(a.destination); o.start(t); o.stop(t + len + 0.05);
}

export const SOUNDS = {
    drop: ['水滴', v => { tone(v, 1250, 0, 0.16, 'sine', 0.32, 1900); tone(v, 1650, 0.11, 0.22, 'sine', 0.24, 2300); }],
    dingdong: ['叮咚', v => { tone(v, 1318.5, 0, 0.55, 'sine', 0.26); tone(v, 1046.5, 0.2, 0.75, 'sine', 0.24); }],
    ding: ['清脆叮', v => { tone(v, 2093, 0, 0.5, 'sine', 0.22); tone(v, 4186, 0, 0.25, 'sine', 0.05); }],
    bubble: ['气泡', v => { tone(v, 400, 0, 0.12, 'sine', 0.35, 1100); }],
    tri: ['三连音', v => { tone(v, 1046.5, 0, 0.16, 'triangle', 0.22); tone(v, 1318.5, 0.1, 0.16, 'triangle', 0.22); tone(v, 1568, 0.2, 0.3, 'triangle', 0.22); }],
    marimba: ['木琴', v => { tone(v, 784, 0, 0.35, 'sine', 0.3); tone(v, 1568, 0, 0.12, 'sine', 0.08); tone(v, 1046.5, 0.14, 0.45, 'sine', 0.28); tone(v, 2093, 0.14, 0.12, 'sine', 0.07); }],
    bell: ['门铃', v => { tone(v, 659.3, 0, 0.9, 'sine', 0.26); tone(v, 523.3, 0.42, 1.1, 'sine', 0.26); }],
    soft: ['轻柔', v => { tone(v, 880, 0, 0.7, 'sine', 0.14); tone(v, 1108.7, 0.08, 0.7, 'sine', 0.1); }],
};
// 失败时固定响一声低的，和出图的声音分开
const FAIL_SOUND = v => { tone(v, 392, 0, 0.22, 'triangle', 0.24); tone(v, 293.7, 0.2, 0.4, 'triangle', 0.24); };

let custom = null;   // 自己上传的提示音（dataURL）
export function setCustomSound(u) { custom = u || null; }
export const hasCustomSound = () => !!custom;

let cur = null;
export function playSound(key, vol = 0.7, fail = false) {
    vol = Math.max(0, Math.min(1, +vol));
    try {
        if (fail) { FAIL_SOUND(vol); return; }
        if (key === 'custom') {
            if (!custom) { (SOUNDS.drop)[1](vol); return; }
            if (cur) { try { cur.pause(); } catch (e) { } }
            cur = new Audio(custom); cur.volume = vol; cur.play().catch(() => { });
            return;
        }
        (SOUNDS[key] || SOUNDS.drop)[1](vol);
    } catch (e) { }
}

// 手机浏览器要先有一次触摸才允许出声：每次碰屏幕都顺手把声音解锁
const unlock = () => { try { AC(); } catch (e) { } };
document.addEventListener('pointerdown', unlock, { capture: true, passive: true });

// 生成期间放一个听不见的声音，让切到别的 App 时声音通道不被挂起，出图时提示音才响得出来
let keep = null;
export function keepAudioAlive(on) {
    try {
        if (on && !keep) {
            const a = AC(), o = a.createOscillator(), g = a.createGain();
            g.gain.value = 0.00001; o.frequency.value = 30; o.connect(g); g.connect(a.destination); o.start();
            keep = o;
        } else if (!on && keep) { keep.stop(); keep = null; }
    } catch (e) { keep = null; }
}

/* 生成时不息屏（Wake Lock）。切出去再回来会自动重新申请 */
let lock = null, want = false;
async function grab() {
    if (!want || lock || document.hidden) return;
    try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch (e) { lock = null; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) grab(); });
export const wakeSupported = () => !!(navigator.wakeLock && navigator.wakeLock.request);
export function keepAwake(on) {
    want = !!on;
    if (want) grab();
    else if (lock) { try { lock.release(); } catch (e) { } lock = null; }
}

// 可以被「取消」打断的等待
export const sleep = (ms, signal) => new Promise((res, rej) => {
    const t = setTimeout(done, ms);
    function done() { signal?.removeEventListener('abort', ab); res(); }
    function ab() { clearTimeout(t); rej(new Error('aborted')); }
    signal?.addEventListener('abort', ab);
});
