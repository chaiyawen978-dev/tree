// 持久化存储：IndexedDB（刷新、关闭、重开都在）
// stores: images 生成图 / refs 参考图 / presets 预设 / kv 设置与草稿
const DB_NAME = 'huatu-studio';
const DB_VER = 1;
let _db = null;

function open() {
    if (_db) return Promise.resolve(_db);
    return new Promise((res, rej) => {
        const r = indexedDB.open(DB_NAME, DB_VER);
        r.onupgradeneeded = () => {
            const d = r.result;
            if (!d.objectStoreNames.contains('images')) {
                const s = d.createObjectStore('images', { keyPath: 'id' });
                s.createIndex('time', 'time');
            }
            if (!d.objectStoreNames.contains('refs')) d.createObjectStore('refs', { keyPath: 'id' });
            if (!d.objectStoreNames.contains('presets')) d.createObjectStore('presets', { keyPath: 'id' });
            if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
        };
        r.onsuccess = () => { _db = r.result; _db.onversionchange = () => { _db.close(); _db = null; }; res(_db); };
        r.onerror = () => rej(r.error || new Error('无法打开本地数据库'));
        r.onblocked = () => rej(new Error('数据库被另一个标签页占用，请关掉其他页面再试'));
    });
}

function tx(store, mode, fn) {
    return open().then(d => new Promise((res, rej) => {
        const t = d.transaction(store, mode);
        const s = t.objectStore(store);
        let out;
        Promise.resolve(fn(s)).then(v => { out = v; });
        t.oncomplete = () => res(out);
        t.onerror = () => rej(t.error || new Error('存储失败'));
        t.onabort = () => rej(t.error || new Error('存储被中止（可能空间不足）'));
    }));
}
const req2p = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const DB = {
    put: (store, val) => tx(store, 'readwrite', s => req2p(s.put(val))),
    get: (store, key) => tx(store, 'readonly', s => req2p(s.get(key))),
    del: (store, key) => tx(store, 'readwrite', s => req2p(s.delete(key))),
    all: (store) => tx(store, 'readonly', s => req2p(s.getAll())),
    kvGet: (key, def) => tx('kv', 'readonly', s => req2p(s.get(key))).then(v => v === undefined ? def : v),
    kvSet: (key, val) => tx('kv', 'readwrite', s => req2p(s.put(val, key))),
};

// 申请持久化，避免浏览器空间紧张时自动清掉
export async function askPersist() {
    try {
        if (navigator.storage && navigator.storage.persisted) {
            if (await navigator.storage.persisted()) return true;
            if (navigator.storage.persist) return await navigator.storage.persist();
        }
    } catch (e) { }
    return false;
}
export async function storageInfo() {
    const out = { persisted: false, usage: 0, quota: 0 };
    try {
        if (navigator.storage?.persisted) out.persisted = await navigator.storage.persisted();
        if (navigator.storage?.estimate) { const e = await navigator.storage.estimate(); out.usage = e.usage || 0; out.quota = e.quota || 0; }
    } catch (e) { }
    return out;
}
