import { pickVerse, refId, type Candidate, type VerseList } from './pick-verse';

export interface Verse extends Candidate {
  refEn: string;
  kjv: string;
  refTa: string;
  ta: string;
}

/** In its own file, so that the rest of the app does not wait for it. */
export const loadVerses = () => import('./verses.json').then((m) => m.default as VerseList<Verse>);

/** The verse for a date, on the phone's own calendar. */
export function verseFor(list: VerseList<Verse>, date: Date): Verse & { id: string } {
  const verse = pickVerse(list, date.getFullYear(), date.getMonth() + 1, date.getDate());
  return { id: refId(verse), ...verse };
}

/** KJV text without the marks for paragraphs (¶) and for words printed in italics ([ ]). */
export const plainKjv = (text: string) => text.replace(/[¶[\]]/g, '').trim();

const KEY = 'lggc.esv';
export type EsvTexts = Record<string, string>;

export function savedEsv(): EsvTexts | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
}

/** Only the coming weeks: Crossway does not allow storing the ESV text of the whole list. */
export async function loadEsv(): Promise<EsvTexts> {
  const res = await fetch('./data/esv.json');
  if (!res.ok) throw new Error(String(res.status));
  const texts = (await res.json()) as EsvTexts;
  if (!Object.keys(texts).length) return savedEsv() ?? {};
  try {
    localStorage.setItem(KEY, JSON.stringify(texts));
  } catch {
    // Shown now, but not kept for offline use.
  }
  return texts;
}
