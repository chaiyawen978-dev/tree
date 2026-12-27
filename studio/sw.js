/* Pictoria：只为能「添加到主屏幕」，不缓存，页面永远是最新的 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
