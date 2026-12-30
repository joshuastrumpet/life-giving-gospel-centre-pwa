// Writes public/bibles/tam_ov.json from the 1957 Tamil O.V. typed by The Free Bible Foundation, word for word.
// Get https://github.com/tfbf/Bible-Tamil-Sathiyavedam-1957, then run:
//   node scripts/import-tamil.mjs <folder>/usfm
// The only thing decoded is the web codes for quotation marks (&quot; and &#39;).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const target = new URL('../public/bibles/tam_ov.json', import.meta.url);
// Short book names, as the app has always shown them. The 1957 pages spell Luke லூக்கா.
const names = JSON.parse(readFileSync(target, 'utf8')).map((b) => b.name);
names[41] = 'லூக்கா';

const files = readdirSync(process.argv[2]).filter((f) => f.endsWith('.usfm')).sort();
if (files.length !== 66) throw new Error(`${files.length} books`);
const books = files.map((file, i) => {
  const chapters = [];
  for (const line of readFileSync(`${process.argv[2]}/${file}`, 'utf8').split(/\r?\n/)) {
    const [, mark, number, rest] = line.match(/^\\(c|v|p) ?(\d*) ?(.*)$/) ?? [];
    if (mark === 'c') {
      if (Number(number) !== chapters.push([])) throw new Error(`${file}: ${line}`);
    } else if (mark === 'v') {
      if (Number(number) !== chapters.at(-1).push(rest.trim()) || !rest.trim()) throw new Error(`${file}: ${line}`);
    } else if (mark === 'p' && rest.trim()) {
      const verses = chapters.at(-1);
      verses.push(`${verses.pop()} ${rest.trim()}`);
    }
  }
  return { name: names[i], chapters };
});
const text = JSON.stringify(books).replace(/&quot;/g, '\\"').replace(/&#39;/g, "'");
writeFileSync(target, text);
console.log(`${JSON.parse(text).flatMap((b) => b.chapters.flat()).length} verses, ${Buffer.byteLength(text)} bytes`);
