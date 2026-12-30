import { useEffect, useState } from 'preact/hooks';

export interface Video {
  id: string;
  title: string;
  category: string;
  series: string;
  publishedDate: string;
  publishedYear: number;
  duration: string;
}
export interface Article {
  id: string;
  title: string;
  author: string;
  labels: string;
  publishedDate: string;
  publishedYear: number;
  summary: string;
  readTimeMinutes: number;
  webUrl: string;
}

export const SPEAKER = 'Ps. Joshua Gnanasekar';
/** The number in a Blogger id, also the name of its text file. */
export const articleNumber = (a: Article) => a.id.match(/post-(\d+)$/)?.[1] ?? '';
export const isTamil = (a: Article) => /[\u0B80-\u0BFF]/.test(a.title + a.summary);

/** The oldest videos came with dates like "2 years ago", which go stale, so show their year instead. */
export const dateLabel = (v: Video) => (/^\d{4}-/.test(v.publishedDate) ? v.publishedDate : String(v.publishedYear));

export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
export const thumbnailUrl = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

/** Loads a list once and shares it between screens; a failed load is tried again next time. */
function listLoader<T>(file: string) {
  let pending: Promise<T[]> | undefined;
  const load = () =>
    (pending ??= fetch(`./data/${file}`)
      .then((r) => {
        if (!r.ok) throw new Error(`${r.status} loading ${file}`);
        return r.json() as Promise<T[]>;
      })
      .catch((e) => {
        pending = undefined;
        throw e;
      }));

  return function useList(): T[] {
    const [list, setList] = useState<T[]>([]);
    useEffect(() => {
      let active = true;
      const run = () => load().then((l) => active && setList(l), console.warn);
      run();
      addEventListener('online', run);
      return () => {
        active = false;
        removeEventListener('online', run);
      };
    }, []);
    return list;
  };
}

export const useVideos = listLoader<Video>('videos.json');
export const useArticles = listLoader<Article>('articles.json');

let chaptersFile: Promise<Record<string, [number, string][]>> | undefined;

/** A video's chapters; empty while loading or when it has none. */
export function useChapters(id: string) {
  const [chapters, setChapters] = useState<{ start: number; title: string }[]>([]);
  useEffect(() => {
    let active = true;
    chaptersFile ??= fetch('./data/chapters.json').then((r) => r.json());
    chaptersFile.then(
      (all) => active && setChapters((all[id] ?? []).map(([start, title]) => ({ start, title }))),
      () => (chaptersFile = undefined),
    );
    return () => {
      active = false;
    };
  }, [id]);
  return chapters;
}
