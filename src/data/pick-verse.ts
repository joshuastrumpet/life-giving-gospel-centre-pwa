// Picks the verse of the day by AO Lab's published rules (MIT, see scripts/verse-of-the-day/LICENSE.txt):
// https://bible.helloao.org/docs/reference/datasets/verse-of-the-day-convention/
// Also run by Node in scripts/, so it imports nothing.

export interface Candidate {
  book: string;
  chapter: number;
  verse: number;
  endVerse?: number;
  categories: string[];
  addedIn?: number | null;
  removedIn?: number | null;
}
export interface Holiday {
  id: string;
  month?: number;
  day?: number;
  dates?: string[];
}
export interface VerseList<T extends Candidate = Candidate> {
  verses: T[];
  holidays: Holiday[];
}

/** FNV-1a, then the MurmurHash3 finalizer. All keys are plain ASCII. */
export function sortKey(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

function pick<T extends Candidate>(from: T[], prefix: string, position: number): T {
  const keyed = from.map((v) => {
    const key = `${prefix}|${v.book} ${v.chapter}:${v.verse}`;
    return { v, key, hash: sortKey(key) };
  });
  keyed.sort((a, b) => a.hash - b.hash || (a.key < b.key ? -1 : 1));
  return keyed[position % keyed.length].v;
}

/** The verse for a calendar date; month counts from 1. */
export function pickVerse<T extends Candidate>({ verses, holidays }: VerseList<T>, year: number, month: number, day: number): T {
  const inUse = verses.filter((v) => (v.addedIn ?? year) <= year && year < (v.removedIn ?? Infinity));
  const two = (n: number) => String(n).padStart(2, '0');
  const date = `${year}-${two(month)}-${two(day)}`;

  const holiday = holidays.find((h) => (h.month === month && h.day === day) || h.dates?.includes(date));
  const own = holiday ? inUse.filter((v) => v.categories.includes(holiday.id)) : [];
  if (holiday && own.length) {
    const days = holiday.dates?.filter((d) => d.startsWith(`${year}-`));
    const position = days ? year * days.length + days.filter((d) => d < date).length : year;
    return pick(own, `|${holiday.id}`, position);
  }
  const ids = new Set(holidays.map((h) => h.id));
  const dayOfYear = (Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / 86_400_000;
  return pick(inUse.filter((v) => !v.categories.some((c) => ids.has(c))), `|${year}`, dayOfYear);
}

export const refId = (v: Candidate) => `${v.book}.${v.chapter}.${v.verse}${v.endVerse ? `-${v.endVerse}` : ''}`;
