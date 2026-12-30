// Writes public/bibles/kjv.json from eBible.org's published King James Version, word for word.
// Get https://ebible.org/Scriptures/eng-kjv2006_vpl.zip, unpack it, then run:
//   node scripts/import-kjv.mjs <folder>/eng-kjv2006_vpl.txt
import { readFileSync, writeFileSync } from 'node:fs';

const target = new URL('../public/bibles/kjv.json', import.meta.url);
const names = JSON.parse(readFileSync(target, 'utf8')).map((b) => b.name);
const codes = [];
const books = [];
for (const line of readFileSync(process.argv[2], 'utf8').split(/\r?\n/)) {
  if (!line) continue;
  const [, code, chapter, verse, text] = line.match(/^(\S+) (\d+):(\d+) (.+)$/);
  if (!codes.includes(code)) {
    codes.push(code);
    books.push({ name: names[codes.length - 1], chapters: [] });
  }
  const { chapters } = books[codes.indexOf(code)];
  if (Number(chapter) > chapters.length) chapters.push([]);
  if (Number(chapter) !== chapters.length || Number(verse) !== chapters.at(-1).push(text)) throw new Error(`Out of order: ${line}`);
}
if (books.length !== 66) throw new Error(`${books.length} books`);
writeFileSync(target, JSON.stringify(books));
console.log(codes.join(' '));
