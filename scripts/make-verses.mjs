// Writes src/data/verses.json: the verse of the day list, with the KJV and Tamil text
// copied unchanged from the Bibles in public/bibles. Run: node scripts/make-verses.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { bookNumber } from './books.mjs';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const kjv = read('../public/bibles/kjv.json');
const tamil = read('../public/bibles/tam_ov.json');
const { verses, holidays } = read('verse-of-the-day/list.json');

const out = verses.map((v) => {
  const book = bookNumber(v.book);
  const end = v.endVerse ?? v.verse;
  const text = (b) => {
    const texts = b[book].chapters[v.chapter - 1].slice(v.verse - 1, end);
    if (texts.length !== end - v.verse + 1) throw new Error(`No such verse: ${JSON.stringify(v)}`);
    return texts.join(' ');
  };
  const place = ` ${v.chapter}:${v.verse}${v.endVerse ? `-${end}` : ''}`;
  const name = kjv[book].name === 'Psalms' ? 'Psalm' : kjv[book].name;
  return JSON.stringify({ ...v, refEn: name + place, kjv: text(kjv), refTa: tamil[book].name + place, ta: text(tamil) });
});
writeFileSync(
  new URL('../src/data/verses.json', import.meta.url),
  `{\n"verses": [\n${out.join(',\n')}\n],\n"holidays": ${JSON.stringify(holidays)}\n}\n`,
);
console.log(`${out.length} verses`);
