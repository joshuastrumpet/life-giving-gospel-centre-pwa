// Adds new videos and articles to public/data. Run: npm run update-content
// With a free YouTube key in the YOUTUBE_API_KEY variable it also completes all old videos at once.
import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import { cleanArticle } from './clean-article.mjs';

const DATA = new URL('../public/data/', import.meta.url);
const CHANNEL = 'https://www.youtube.com/@joshuagnanasekar';
const CHANNEL_ID = 'UCn1alruAB0AlUG7-P-EPwAg';
const RSS = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
const OLD_VIDEOS_PER_RUN = 20;
const BLOG = 'https://pilgrimechoes.blogspot.com/feeds/posts/default?alt=json';

async function get(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'en' },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`${res.status} from ${url}`);
  return res.text();
}
const load = async (name) => JSON.parse(await readFile(new URL(name, DATA), 'utf8'));
async function save(name, value) {
  const tmp = new URL(`${name}.tmp`, DATA);
  await writeFile(tmp, typeof value === 'string' ? value : JSON.stringify(value));
  await rename(tmp, new URL(name, DATA)); // Never leaves a half-written file.
}

// Same rules as Android MediaContentRepository.
export function cleanTitle(raw) {
  return raw.replace(/#[\p{L}\p{M}\p{N}_]+/gu, '').replaceAll('- Joshua TG', '').replaceAll('I SHALOM', '').trim();
}
export function classifyTitle(raw) {
  const t = raw.toLowerCase();
  const has = (...words) => words.some((w) => t.includes(w));
  if (has('shorts')) return 'Shorts';
  if (has('truth anchor', 'apologetic', 'silent christian')) return 'Apologetics & TAM';
  if (has('bible study', 'class', 'romans', 'ezekiel', 'luke', 'genesis', 'ephesians', 'proverbs')) return 'Bible Studies';
  if (has('retreat', 'christmas', 'easter', 'good friday', 'special')) return 'Special Meetings';
  return 'Sunday Sermons';
}
export function formatLength(seconds) {
  if (!seconds) return ''; // Unknown, or a live stream: show nothing rather than a guess.
  const [h, m, s] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  const ss = String(s).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** Chapters as [start second, title], the same source and rules as Android fetchYouTubeChapters. */
export function readChapters(html) {
  const found = new Map();
  const re = /"chapterRenderer":\{"title":\{"simpleText":("(?:\\.|[^"\\])*")\},"timeRangeStartMillis":(\d+)/g;
  for (const [, title, ms] of html.matchAll(re)) {
    const start = Math.round(Number(ms) / 1000);
    const text = JSON.parse(title).trim();
    if (text && !found.has(start)) found.set(start, text);
  }
  return [...found].sort((a, b) => a[0] - b[0]);
}

/** Pages may give US time; the RSS feed, and so the Android app, uses UTC dates. */
function describe(id, rawTitle, published, seconds) {
  const date = new Date(published).toISOString().slice(0, 10);
  return {
    id,
    title: cleanTitle(rawTitle),
    category: classifyTitle(rawTitle),
    series: '',
    publishedDate: date,
    publishedYear: Number(date.slice(0, 4)),
    publishedTimestamp: Date.parse(published),
    duration: formatLength(seconds),
  };
}

async function readVideo(id) {
  const html = await get(`https://www.youtube.com/watch?v=${id}`);
  const pick = (re) => html.match(re)?.[1];
  const owner = pick(/"externalChannelId":"([^"]+)"/);
  const title = pick(/"videoDetails":\{"videoId":"[^"]+","title":"((?:\\.|[^"\\])*)"/);
  const published = pick(/"publishDate":"([^"]+)"/);
  if (!title || !published) throw new Error(`Could not read video ${id}`);
  if (owner !== CHANNEL_ID) return null;
  const seconds = Number(pick(/"lengthSeconds":"(\d+)"/));
  return { video: describe(id, JSON.parse(`"${title}"`), published, seconds), chapters: readChapters(html) };
}

const renumber = (list) => list.map((item, i) => ({ ...item, sortOrder: i }));

/** Chapters written in a video's description: lines with a time, starting at 0:00, at least three of them. */
export function chaptersFromDescription(text) {
  const found = [];
  for (const line of text.split('\n')) {
    const m = line.match(/^\W*((?:\d{1,2}:)?\d{1,2}:\d{2})\)?\s*[-–—:|.)\]]*\s*(\S.*)$/u);
    if (!m) continue;
    const start = m[1].split(':').reduce((sum, n) => sum * 60 + Number(n), 0);
    if (found.length ? start > found.at(-1)[0] : start === 0) found.push([start, m[2].trim()]);
  }
  return found.length >= 3 ? found : [];
}

/** "PT1H2M3S" as seconds. */
export function parseDuration(iso) {
  const [, d, h, m, s] = iso?.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/) ?? [];
  return Number(d ?? 0) * 86400 + Number(h ?? 0) * 3600 + Number(m ?? 0) * 60 + Number(s ?? 0);
}

/** One video as the official YouTube Data API describes it. */
export function videoFromApi({ id, snippet, contentDetails }) {
  return {
    video: describe(id, snippet.title, snippet.publishedAt, parseDuration(contentDetails?.duration)),
    chapters: chaptersFromDescription(snippet.description ?? ''),
  };
}

async function readWithKey(key, ids) {
  const read = new Map();
  for (let i = 0; i < ids.length; i += 50) {
    const query = new URLSearchParams({ part: 'snippet,contentDetails', id: ids.slice(i, i + 50).join(','), key });
    const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?${query}`, { signal: AbortSignal.timeout(20_000) });
    // The address holds the key, so it must never appear in a message.
    if (!res.ok) throw new Error(`YouTube key: ${res.status} ${(await res.json().catch(() => null))?.error?.message ?? ''}`);
    for (const item of (await res.json()).items) {
      if (item.snippet.channelId === CHANNEL_ID) read.set(item.id, videoFromApi(item));
    }
  }
  return read;
}

/** The channel's 50 newest videos, from YouTube's official list. */
async function newestWithKey(key) {
  const query = new URLSearchParams({ part: 'contentDetails', playlistId: `UU${CHANNEL_ID.slice(2)}`, maxResults: 50, key });
  const res = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?${query}`, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`YouTube key: ${res.status}`);
  return (await res.json()).items.map((item) => `"videoId":"${item.contentDetails.videoId}"`).join();
}

/** Without a key: reads the public pages, a few and slowly, because YouTube refuses fast readers. */
async function readPages(ids) {
  const read = new Map();
  let problem;
  for (const id of ids) {
    try {
      const result = await readVideo(id);
      if (result) read.set(id, result);
    } catch (e) {
      problem = e;
      if (e.message.startsWith('429')) break; // "Too many requests": stop until the next run.
    }
    await new Promise((done) => setTimeout(done, 2000));
  }
  return { read, problem };
}

/** Title and date from the RSS feed, for new videos whose page could not be read. */
export function readFeed(xml) {
  const text = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, n) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[n]);
  return [...xml.matchAll(/<entry>[\s\S]*?<\/entry>/g)].map(([entry]) => {
    const pick = (tag) => entry.match(new RegExp(`<${tag}>([^<]*)</${tag}>`))?.[1] ?? '';
    return describe(pick('yt:videoId'), text(pick('title')), pick('published'), 0);
  });
}

async function updateVideos() {
  const known = await load('videos.json');
  const knownIds = new Set(known.map((v) => v.id));
  const key = process.env.YOUTUBE_API_KEY;
  // Any one of these is enough to find new videos; YouTube's feed is sometimes down.
  const sources = await Promise.allSettled([get(RSS), ...['videos', 'shorts', 'streams'].map((t) => get(`${CHANNEL}/${t}`)), key ? newestWithKey(key) : '']);
  const found = sources.map((s) => s.value ?? '');
  const feed = found[0];
  if (!found.some((page) => /(?:<yt:videoId>|"videoId":")/.test(page))) throw new Error('YouTube: no list of videos could be read');
  const ids = new Set();
  for (const page of found) {
    for (const m of page.matchAll(/(?:<yt:videoId>|"videoId":")([\w-]{11})/g)) if (!knownIds.has(m[1])) ids.add(m[1]);
  }

  // Older videos still need a real date, a length or their chapters, newest first.
  const chapters = await load('chapters.json').catch(() => ({}));
  const waiting = known.filter((v) => !chapters[v.id] || !v.duration || !/^\d{4}-/.test(v.publishedDate)).map((v) => v.id);
  const { read, problem } = key
    ? { read: await readWithKey(key, [...ids, ...waiting]) }
    : await readPages([...ids, ...waiting.slice(0, OLD_VIDEOS_PER_RUN)]);

  for (const [id, r] of read) chapters[id] = r.chapters; // Empty means "read, has none".
  const inFeed = new Map(readFeed(feed).map((v) => [v.id, v]));
  const fresh = [...ids].map((id) => read.get(id)?.video ?? inFeed.get(id)).filter(Boolean);
  fresh.sort((a, b) => b.publishedTimestamp - a.publishedTimestamp);
  const completed = known.map((v) => {
    const video = read.get(v.id)?.video;
    if (!video) return v;
    const { publishedDate, publishedYear, publishedTimestamp } = video;
    return { ...v, publishedDate, publishedYear, publishedTimestamp, duration: video.duration || v.duration };
  });
  if (read.size) await save('chapters.json', chapters);
  if (read.size || fresh.length) await save('videos.json', renumber([...fresh, ...completed]));
  console.log(`Videos: ${fresh.length} new, ${known.filter((v) => read.has(v.id)).length} older ones completed, ${known.length + fresh.length} in all`);
  if (problem) throw problem;
}

/** Saves each article's full text to data/articles/<post number>.html */
async function saveBodies(entries) {
  for (const e of entries) {
    const number = e.id.$t.match(/post-(\d+)$/)?.[1];
    if (number && e.content?.$t) await save(`articles/${number}.html`, cleanArticle(e.content.$t, e.title.$t));
  }
}

export async function updateArticles() {
  const known = await load('articles.json');
  const knownIds = new Set(known.map((a) => a.id));
  await mkdir(new URL('articles/', DATA), { recursive: true });
  const saved = await readdir(new URL('articles/', DATA));
  const readPage = async (start, size) => JSON.parse(await get(`${BLOG}&max-results=${size}&start-index=${start}`)).feed;
  const feed = await readPage(1, 25);
  const entries = feed.entry ?? [];
  const total = Number(feed.openSearch$totalResults.$t);
  // Blogger may send fewer than asked, so continue from what really came.
  while (saved.length < known.length && entries.length < total) {
    const page = (await readPage(entries.length + 1, 50)).entry ?? [];
    if (!page.length) break;
    entries.push(...page);
  }
  await saveBodies(entries);
  const fresh = entries
    .filter((e) => !knownIds.has(e.id.$t))
    .map((e) => {
      const text = (e.content?.$t ?? '').replace(/<[^>]*>/g, ' ').replaceAll('&nbsp;', ' ').replace(/\s+/g, ' ').trim();
      const url = e.link?.find((l) => l.rel === 'alternate')?.href ?? 'https://pilgrimechoes.blogspot.com/';
      return {
        id: e.id.$t,
        title: e.title.$t,
        author: 'Joshua TG',
        labels: (e.category ?? []).map((c) => c.term.trim()).filter(Boolean).join(','),
        publishedDate: e.published.$t.slice(0, 10),
        publishedYear: Number(e.published.$t.slice(0, 4)),
        summary: text.slice(0, 160) + (text.length > 160 ? '...' : ''),
        readTimeMinutes: Math.max(3, Math.floor(text.split(' ').length / 160)),
        webUrl: url.includes('m=1') ? url : `${url}${url.includes('?') ? '&' : '?'}m=1`,
      };
    });
  if (fresh.length) await save('articles.json', renumber([...fresh, ...known]));
  console.log(`Articles: ${fresh.length} new, ${known.length + fresh.length} in all (blog has ${total})`);
}

if (process.argv[1]?.endsWith('update-content.mjs')) {
  // One source failing must not stop the other.
  for (const r of await Promise.allSettled([updateVideos(), updateArticles()])) {
    if (r.status === 'rejected') {
      console.error(r.reason.message);
      process.exitCode = 1;
    }
  }
}
