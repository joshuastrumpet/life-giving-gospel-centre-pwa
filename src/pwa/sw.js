// Service worker: makes the app open without internet. vite.config.ts fills in the two names below.
const VERSION = '__VERSION__';
const FILES = __FILES__;

const SHELL = `lggc-shell-${VERSION}`;
const DATA = 'lggc-data';
const LISTS = ['data/videos.json', 'data/articles.json', 'data/chapters.json', 'data/esv.json'];
const url = (path) => new URL(path, registration.scope).href;

addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const shell = await caches.open(SHELL);
      await shell.addAll(FILES.map((f) => new Request(url(f), { cache: 'reload' })));
      const data = await caches.open(DATA);
      await Promise.allSettled(LISTS.map((f) => data.add(url(f)))); // Fetched again when first used.
      await skipWaiting();
    })(),
  );
});

addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith('lggc-shell-') && key !== SHELL) await caches.delete(key);
      }
      await clients.claim();
    })(),
  );
});

/** Newest from the internet; the saved copy when offline or after 4 seconds. */
async function newest(event) {
  const { request } = event;
  const cache = await caches.open(DATA);
  const fromWeb = fetch(request, { cache: 'no-cache' }).then(async (res) => {
    if (res.ok) await cache.put(request, res.clone());
    return res;
  });
  event.waitUntil(fromWeb.catch(() => {}));
  const saved = await cache.match(request, { ignoreVary: true });
  if (!saved) return fromWeb;
  const slow = new Promise((done) => setTimeout(done, 4000, saved));
  return Promise.race([fromWeb.then((res) => (res.ok ? res : saved)).catch(() => saved), slow]);
}

/** Hosts may mark files as different per caller ("Vary"); ours never are. */
const savedOrWeb = async (request) =>
  (await caches.match(request, { ignoreSearch: true, ignoreVary: true })) ?? fetch(request);

addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(registration.scope)) return;
  const path = request.url.slice(registration.scope.length).replace(/[?#].*$/, '');
  if (path.startsWith('data/')) event.respondWith(newest(event));
  else if (path === '' || path === 'index.html') event.respondWith(savedOrWeb(url('index.html')));
  else if (!path.startsWith('bibles/') && !path.startsWith('calendar/')) event.respondWith(savedOrWeb(request));
});

// Church messages. iPhones stop allowing notifications if a message arrives and nothing is shown.
addEventListener('push', (event) => {
  let message = {};
  try {
    message = event.data.json().notification ?? {};
  } catch {
    // Not a church message; still show something.
  }
  event.waitUntil(
    (async () => {
      await registration.showNotification(message.title ?? 'Life Giving Gospel Centre', {
        body: message.body ?? '',
        icon: url('icons/icon-192.png'),
      });
      for (const client of await clients.matchAll({ type: 'window' })) client.postMessage('message-arrived');
    })(),
  );
});

addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const open = await clients.matchAll({ type: 'window' });
      if (!open[0]) return clients.openWindow(url('#/home/messages/all'));
      open[0].postMessage('message-tapped');
      await open[0].focus();
    })(),
  );
});
