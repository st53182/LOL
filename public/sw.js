// Туманный Компас — service worker: уведомления «Ваш ход», когда игра закрыта.
// Ничего не кэширует: игра всегда грузится свежей с сервера.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Туманный Компас', {
    body: d.body || 'Ваш ход в экспедиции.', tag: d.tag || 'tk-turn', renotify: true,
    icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', data: { url: d.url || '/' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) { c.navigate && c.url !== new URL(url, self.location.origin).href && c.navigate(url); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
