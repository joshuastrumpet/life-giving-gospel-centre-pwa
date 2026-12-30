export interface Chapter {
  start: number;
  title: string;
}

export function formatSeconds(total: number): string {
  const t = Math.max(0, Math.floor(total));
  const [h, m, s] = [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60].map((n) => String(n).padStart(2, '0'));
  return t >= 3600 ? `${Number(h)}:${m}:${s}` : `${m}:${s}`;
}

/** "1:02:03" → 3723. Used until the player reports the real length. */
export const parseLength = (text: string) => text.split(':').reduce((sum, part) => sum * 60 + (Number(part) || 0), 0);

/** Index of the chapter being played, or -1 without chapters. */
export function chapterAt(chapters: Chapter[], time: number): number {
  return Math.max(chapters.findLastIndex((c) => c.start <= time), chapters.length ? 0 : -1);
}
