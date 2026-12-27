/* Pictoria：每次都拿最新的页面、样式和脚本，不用旧缓存（更新后不会再出现新功能配旧样式） */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
    const r = e.request;
    if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
    e.respondWith(fetch(r, { cache: 'no-store' }).catch(() => fetch(r)));
});
