/* Neftis service worker: installability, notification clicks, and no cache surprises. */

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Keep requests untouched. This handler only makes the worker eligible to control the page.
self.addEventListener('fetch', () => {});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  let target = '/ai';
  try {
    target = new URL((event.notification.data && event.notification.data.url) || '/ai', self.location.origin).href;
  } catch {
    target = new URL('/ai', self.location.origin).href;
  }
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if (new URL(client.url).origin !== self.location.origin) continue;
      await client.focus();
      if ('navigate' in client) await client.navigate(target).catch(() => {});
      return;
    }
    if (self.clients.openWindow) await self.clients.openWindow(target);
  })());
});
