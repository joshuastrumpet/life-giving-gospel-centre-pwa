/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JavaScript file without types
import { cleanArticle } from '../../scripts/clean-article.mjs';
// @ts-expect-error plain JavaScript file without types
import { chaptersFromDescription, classifyTitle, cleanTitle, formatLength, parseDuration, readChapters, readFeed, videoFromApi } from '../../scripts/update-content.mjs';
// @ts-expect-error plain JavaScript file without types
import { countVerses, fetchEsv, passagesFrom } from '../../scripts/update-esv.mjs';
import { EDITIONS } from '../screens/resources/editions';
import { calendarFile } from './calendar';
import { ASSEMBLIES } from './church';
import { sortKey, type VerseList } from './pick-verse';
import { verseFor, type Verse } from './verse-of-the-day';

describe('verse of the day', () => {
  const list = JSON.parse(readFileSync('src/data/verses.json', 'utf8')) as VerseList<Verse>;
  const on = (y: number, m: number, d: number) => verseFor(list, new Date(y, m - 1, d, 23, 59)).id;
  it("gives AO Lab's published answers", () => {
    expect(sortKey('')).toBe(2872998923);
    expect(sortKey('|2026|JHN 3:16')).toBe(1930190452);
    expect(on(2026, 1, 1)).toBe('PSA.32.1');
    expect(on(2026, 4, 3)).toBe('LUK.23.33'); // Good Friday
    expect(on(2026, 4, 5)).toBe('MAT.28.9'); // Easter
    expect(on(2026, 4, 6)).toBe('REV.1.17-18');
    expect(on(2026, 6, 15)).toBe('EST.4.14');
    expect(on(2026, 10, 28)).toBe('PSA.136.1');
    expect(on(2026, 10, 31)).toBe('EPH.5.8');
    expect(on(2026, 11, 29)).toBe('MAL.3.1');
    expect(on(2026, 12, 24)).toBe('MAT.1.21');
    expect(on(2026, 12, 25)).toBe('ISA.9.6');
    expect(on(2026, 12, 31)).toBe('EZK.36.26');
  });
  it('never repeats a verse within a year', () => {
    for (let y = 2026; y < 2031; y++) {
      const ids = [];
      for (let d = new Date(y, 0, 1); d.getFullYear() === y; d.setDate(d.getDate() + 1)) ids.push(verseFor(list, d).id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
  it('copies the text unchanged from the Bibles', () => {
    const kjv = readFileSync('public/bibles/kjv.json', 'utf8');
    const tamil = readFileSync('public/bibles/tam_ov.json', 'utf8');
    for (const v of list.verses.filter((v) => !v.endVerse)) {
      expect(kjv).toContain(JSON.stringify(v.kjv));
      expect(tamil).toContain(JSON.stringify(v.ta));
    }
  });
  it('keeps the ESV under the 500 verses Crossway allows, and unchanged', async () => {
    for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2041, 0, 1); t += 86_400_000 * 300) expect(countVerses(passagesFrom(t))).toBeLessThan(200);
    let asked = '';
    const get = async (url: URL) => ((asked = url.searchParams.get('q')!), new Response(JSON.stringify({ passages: ['One “a,”\n b.\n\n', 'Two'] })));
    const two = [list.verses.find((v) => v.refEn === 'John 3:16')!, list.verses.find((v) => v.refEn === 'Proverbs 3:5-6')!];
    expect(await fetchEsv(two, 'key', get)).toEqual({ 'JHN.3.16': 'One “a,” b.', 'PRO.3.5-6': 'Two' });
    expect(asked).toBe('John 3:16;Proverbs 3:5-6');
    await expect(fetchEsv(two.slice(1), 'key', get)).rejects.toThrow('missing');
  });
});

describe('content updater', () => {
  it('cleans and sorts titles like Android', () => {
    expect(cleanTitle('Grace #shorts #தமிழ் - Joshua TG')).toBe('Grace');
    expect(classifyTitle('Truth #Shorts')).toBe('Shorts');
    expect(classifyTitle('Romans Bible study - class 34')).toBe('Bible Studies');
    expect(classifyTitle('A Christmas message')).toBe('Special Meetings');
    expect(classifyTitle('Real Peace')).toBe('Sunday Sermons');
  });
  it('never invents a video length', () => {
    expect(formatLength(109)).toBe('1:49');
    expect(formatLength(4323)).toBe('1:12:03');
    expect(formatLength(0)).toBe('');
    expect(formatLength(NaN)).toBe('');
  });
});

describe('article text', () => {
  it('drops everything that could run code', () => {
    const bad = `<p onclick="x()">A<script>evil()</script><a href="javascript:evil()">b</a><img src="data:x" onerror="evil()"><iframe src="https://x.y"></iframe></p>`;
    expect(cleanArticle(bad, 'Title')).toBe('<p>A<a>b</a></p>');
    expect(cleanArticle('1 < 2 <b', 'Title')).toBe('1 &lt; 2 &lt;b');
  });
  it('keeps bold and italic, and drops clutter and a repeated title', () => {
    const word = `<h1>My  Title</h1><p><span style="font-weight:700">Bold <span style="color:red">x</span></span> <span style="font-style: italic">it</span></p><p>&nbsp;</p>`;
    expect(cleanArticle(word, 'My Title')).toBe('<p><strong>Bold x</strong> <em>it</em></p>');
  });
});

describe('chapters', () => {
  it('reads them from a video page in order, once each', () => {
    const one = (t: string, ms: number) => `"chapterRenderer":{"title":{"simpleText":"${t}"},"timeRangeStartMillis":${ms}`;
    expect(readChapters(one('B \\"q\\"', 65000) + one('A', 0) + one('A', 0))).toEqual([[0, 'A'], [65, 'B "q"']]);
  });
});

describe('YouTube key', () => {
  it('reads chapters from a description only when they are real chapters', () => {
    expect(chaptersFromDescription('Hello\n0:00 அறிமுகம்\n1:19 - Romans\n(1:02:03) End\nCall 10:30 AM')).toEqual([[0, 'அறிமுகம்'], [79, 'Romans'], [3723, 'End']]);
    expect(chaptersFromDescription('0:00 A\n2:00 B')).toEqual([]);
    expect(chaptersFromDescription('9:30 AM Service\n10:00 B\n11:00 C')).toEqual([]);
  });
  it('reads a video', () => {
    expect(parseDuration('PT1H2M3S')).toBe(3723);
    expect(parseDuration('P0D')).toBe(0);
    const { video } = videoFromApi({
      id: 'x',
      snippet: { title: 'Romans #tag', publishedAt: '2024-05-01T20:00:00Z', description: '' },
      contentDetails: { duration: 'PT36M50S' },
    });
    expect(video).toMatchObject({ title: 'Romans', category: 'Bible Studies', publishedDate: '2024-05-01', duration: '36:50' });
  });
  it('can use the feed alone', () => {
    const xml = '<entry><yt:videoId>abc</yt:videoId><title>Faith &amp; Hope</title><published>2026-12-28T10:00:00+00:00</published></entry>';
    expect(readFeed(xml)).toMatchObject([{ id: 'abc', title: 'Faith & Hope', publishedDate: '2026-12-28', duration: '' }]);
  });
});

describe('files that must match the code', () => {
  it('calendar files are up to date and start on the right day', () => {
    for (const a of ASSEMBLIES) {
      for (const m of a.meetings) {
        const file = calendarFile(a, m);
        expect(readFileSync(`public/calendar/${m.id}.ics`, 'utf8')).toBe(file);
        const [, y, mo, d] = file.match(/DTSTART;TZID=Asia\/Kolkata:(\d{4})(\d\d)(\d\d)/)!.map(Number);
        const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        expect(m.day).toContain(names[new Date(y, mo - 1, d).getDay()]);
      }
    }
    expect(calendarFile(ASSEMBLIES[0], ASSEMBLIES[0].meetings[1])).toContain(':20270109T193000');
  });
  it('every Bible is complete and its size is right', () => {
    for (const e of EDITIONS) {
      const raw = readFileSync(`public/bibles/${e.id}.json`);
      expect(raw.length).toBe(e.bytes);
      const books = JSON.parse(raw.toString()) as { chapters: string[][] }[];
      expect(books.length).toBe(66);
      expect(books.reduce((n, b) => n + b.chapters.length, 0)).toBe(1189);
      expect(books.every((b) => b.chapters.every((c) => c.length && c.every(Boolean)))).toBe(true);
    }
  });
});
