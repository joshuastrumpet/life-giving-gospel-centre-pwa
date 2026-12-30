// Writes public/data/esv.json: the ESV text of the daily verses for yesterday and the next 60 days,
// exactly as Crossway's service sends it. Needs ESV_API_KEY (free, from https://api.esv.org).
// Crossway allows at most 500 stored verses, so the whole list must never be saved,
// and the file must never go into git (it is in .gitignore).
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { pickVerse, refId } from '../src/data/pick-verse.ts';

const DAYS = 60;
const target = new URL('../public/data/esv.json', import.meta.url);
const list = JSON.parse(readFileSync(new URL('../src/data/verses.json', import.meta.url), 'utf8'));

/** The passages for the days around a moment, each once. */
export function passagesFrom(now) {
  const passages = new Set();
  for (let i = -1; i <= DAYS; i++) {
    const d = new Date(now + i * 86_400_000);
    passages.add(pickVerse(list, d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()));
  }
  return [...passages];
}

export const countVerses = (passages) => passages.reduce((n, p) => n + (p.endVerse ?? p.verse) - p.verse + 1, 0);

export async function fetchEsv(wanted, key, get = fetch) {
  if (countVerses(wanted) > 500) throw new Error('More verses than Crossway allows');
  const url = new URL('https://api.esv.org/v3/passage/text/');
  url.searchParams.set('q', wanted.map((p) => p.refEn).join(';'));
  for (const extra of ['passage-references', 'verse-numbers', 'first-verse-numbers', 'footnotes', 'footnote-body', 'headings', 'short-copyright', 'passage-horizontal-lines', 'heading-horizontal-lines'])
    url.searchParams.set(`include-${extra}`, 'false');
  for (const indent of ['paragraphs', 'poetry-lines', 'declares', 'psalm-doxology']) url.searchParams.set(`indent-${indent}`, '0');
  url.searchParams.set('indent-poetry', 'false');
  const res = await get(url, { headers: { Authorization: `Token ${key}` } });
  if (!res.ok) throw new Error(`ESV service: ${res.status}`);
  const { passages } = await res.json();
  if (passages?.length !== wanted.length || passages.some((p) => !p.trim())) throw new Error('ESV service: some verses are missing');
  // Only line breaks and spaces are joined; words and punctuation stay as they came.
  return Object.fromEntries(wanted.map((p, i) => [refId(p), passages[i].trim().replace(/\s+/g, ' ')]));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  let verses = {};
  try {
    if (!process.env.ESV_API_KEY) throw new Error('No ESV_API_KEY: the app shows the KJV');
    verses = await fetchEsv(passagesFrom(Date.now()), process.env.ESV_API_KEY);
  } catch (e) {
    console.warn(e.message);
  }
  writeFileSync(target, JSON.stringify(verses));
  console.log(`${Object.keys(verses).length} ESV passages saved`);
}
