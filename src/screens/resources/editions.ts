import { useEffect, useState } from 'preact/hooks';

export type Language = 'en' | 'ta';
export interface Edition {
  id: string;
  language: Language;
  title: string;
  subtitle: string;
  license: string;
  notice: string;
  size: string;
  /** Exact file size, for the download percentage. */
  bytes: number;
}

export const EDITIONS: Edition[] = [
  {
    id: 'kjv',
    language: 'en',
    title: 'King James Version (KJV)',
    subtitle: 'Classic 1611/1769 English translation',
    license: 'Public Domain',
    notice: 'King James Version, standard text of 1769, from eBible.org. Public Domain (outside the UK, where Crown rights apply).',
    size: '~4.2 MB',
    bytes: 4266670,
  },
  {
    id: 'bbe',
    language: 'en',
    title: 'Bible in Basic English (BBE)',
    subtitle: 'Simple, clear everyday English',
    license: 'Public Domain',
    notice: 'Bible in Basic English (1949/1965), translated by S. H. Hooke. Public Domain.',
    size: '~4.3 MB',
    bytes: 4243677,
  },
  {
    id: 'tam_ov',
    language: 'ta',
    title: 'தமிழ் வேதாகமம் (Tamil OV)',
    subtitle: 'பழைய மொழிபெயர்ப்பு • Traditional Tamil Bible',
    license: 'Public Domain',
    notice: 'தமிழ் பழைய மொழிபெயர்ப்பு (Tamil Old Version), 1957, The Bible Society of India and Ceylon, Madras. Typed by The Free Bible Foundation.',
    size: '~12.5 MB', // Android says 6.5, but this is the real size.
    bytes: 12518169,
  },
];

export interface Book {
  name: string;
  chapters: string[][];
}
export type DownloadState = 'checking' | 'none' | 'saved' | { progress: number } | { error: string };

const CACHE = 'lggc-bibles';
const fileUrl = (id: string) => `./bibles/${id}.json`;

const states = new Map<string, DownloadState>();
const listeners = new Set<() => void>();
function setState(id: string, state: DownloadState) {
  states.set(id, state);
  listeners.forEach((f) => f());
}

async function check(id: string) {
  const saved = 'caches' in window && (await (await caches.open(CACHE)).match(fileUrl(id)));
  if (states.get(id) === 'checking') setState(id, saved ? 'saved' : 'none');
}

/** The download state of every edition. Downloads go on when the screen is closed. */
export function useDownloads() {
  const [, redraw] = useState(0);
  useEffect(() => {
    const update = () => redraw((n) => n + 1);
    listeners.add(update);
    for (const { id } of EDITIONS) {
      if (states.has(id)) continue;
      states.set(id, 'checking');
      check(id).catch(() => setState(id, 'none'));
    }
    return () => void listeners.delete(update);
  }, []);
  return (id: string): DownloadState => states.get(id) ?? 'checking';
}

export async function download({ id, bytes }: Edition) {
  if (typeof states.get(id) === 'object' && 'progress' in (states.get(id) as object)) return;
  setState(id, { progress: 0 });
  try {
    const cache = await caches.open(CACHE);
    const res = await fetch(fileUrl(id), { cache: 'no-cache' });
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
    const parts: Uint8Array<ArrayBuffer>[] = [];
    let received = 0;
    const reader = res.body.getReader();
    for (let r = await reader.read(); !r.done; r = await reader.read()) {
      parts.push(r.value);
      received += r.value.length;
      setState(id, { progress: Math.min(received / bytes, 0.99) });
    }
    const file = new Blob(parts, { type: 'application/json' });
    JSON.parse(await file.text()); // Never keep a broken download.
    await cache.put(fileUrl(id), new Response(file));
    setState(id, 'saved');
    void navigator.storage?.persist?.(); // Asks the phone not to clear it.
  } catch (e) {
    console.warn(e);
    setState(id, { error: navigator.onLine ? 'Download failed. Please try again.' : 'You are offline. Connect and try again.' });
  }
}

let open: { id: string; books: Book[] } | undefined;

export async function remove({ id }: Edition) {
  await (await caches.open(CACHE)).delete(fileUrl(id));
  if (open?.id === id) open = undefined;
  setState(id, 'none');
}

/** The saved text of an edition, or null when it is not downloaded. */
export async function loadBooks(id: string): Promise<Book[] | null> {
  if (open?.id === id) return open.books;
  if (!('caches' in window)) return null;
  const file = await (await caches.open(CACHE)).match(fileUrl(id));
  if (!file) return null;
  open = { id, books: await file.json() };
  return open.books;
}
