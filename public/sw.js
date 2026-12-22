const CACHE_NAME = 'novahub-v23-fast';
const APP_SHELL = [
  './',
  './index.html',
  './chat.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Network-first for same-origin files: updates arrive immediately when
  // online, while the versioned cache is only an offline fallback.
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached) return cached;
        if (request.mode === 'navigate') {
          const shell = await caches.match('./index.html');
          if (shell) return shell;
        }
        throw new Error('Offline and no cached copy is available.');
      })
  );
});

// Stealth push handler: never shows the real message or sender name.
self.addEventListener('push', (event) => {
  const decoyMessages = [
    'New high score challenge! Play now',
    'Daily spin reward ready! Play now',
    'New puzzle level unlocked! Play now'
  ];
  const bodyText = decoyMessages[Math.floor(Math.random() * decoyMessages.length)];
  event.waitUntil(
    self.registration.showNotification('NovaHub Arcade', {
      body: bodyText,
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-192.png',
      vibrate: [150, 70, 150],
      tag: 'novahub-stealth-alert',
      renotify: true,
      data: { url: './index.html' }
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || './index.html';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    })
  );
});
