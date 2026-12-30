const PREFIX = 'lggc-app-';

/** After an app is opened once, quietly saves all its files so it works without internet. */
export async function keepOffline(id: string) {
  if (!('caches' in window) || !navigator.onLine) return;
  try {
    const base = `./ministry_apps/${id}/`;
    const res = await fetch(`${base}files.json`, { cache: 'no-cache' });
    if (!res.ok) return;
    const { version, files } = (await res.json()) as { version: string; files: string[] };
    const name = `${PREFIX}${id}-${version}`;
    const cache = await caches.open(name);
    const saved = new Set((await cache.keys()).map((r) => r.url));
    const queue = files.map((f) => new URL(base + f, location.href).href).filter((url) => !saved.has(url));
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        for (let url; (url = queue.shift()); ) {
          const file = await fetch(url, { cache: 'no-cache' });
          if (!file.ok) throw new Error(`${file.status} ${url}`);
          await cache.put(url, file);
        }
      }),
    );
    // Complete: an older copy is no longer needed.
    for (const key of await caches.keys()) {
      if (key.startsWith(`${PREFIX}${id}-`) && key !== name) await caches.delete(key);
    }
  } catch (e) {
    console.warn('Could not save the app for offline use yet', e); // Continues next time it is opened.
  }
}
