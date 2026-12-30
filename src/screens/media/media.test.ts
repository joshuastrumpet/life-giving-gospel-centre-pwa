import { describe, expect, it } from 'vitest';
import { chapterAt, formatSeconds, parseLength } from './chapters';
import { applyFilters, countBy, isUnfiltered, NO_FILTERS, yearsOf, type Reader } from './filter';

const items = [
  { id: 1, group: 'Sunday', year: 2026, tags: ['Luke'], text: 'Grace and Truth' },
  { id: 2, group: 'Study', year: 2025, tags: ['Romans', 'Luke'], text: 'நம்பிக்கை' },
  { id: 3, group: 'Sunday', year: 2025, tags: [], text: 'Hope' },
];
const read: Reader<(typeof items)[number]> = {
  group: (i) => i.group,
  year: (i) => i.year,
  tags: (i) => i.tags,
  searchText: (i) => [i.text],
};
const ids = (f: object) => applyFilters(items, { ...NO_FILTERS, ...f }, read).map((i) => i.id);

describe('filters', () => {
  it('combines group, year, tag and search', () => {
    expect(ids({})).toEqual([1, 2, 3]);
    expect(ids({ group: 'Sunday', year: 2025 })).toEqual([3]);
    expect(ids({ tag: 'Luke' })).toEqual([1, 2]);
    expect(ids({ query: '  gRACE ' })).toEqual([1]);
    expect(ids({ query: 'நம்பி' })).toEqual([2]);
  });
  it('shows oldest first without changing the original list', () => {
    expect(ids({ newestFirst: false })).toEqual([3, 2, 1]);
    expect(items[0].id).toBe(1);
  });
  it('knows when anything is chosen', () => {
    expect(isUnfiltered({ ...NO_FILTERS, query: ' ' })).toBe(true);
    expect(isUnfiltered({ ...NO_FILTERS, newestFirst: false })).toBe(false);
  });
  it('counts tags and lists years', () => {
    expect(countBy(['a', '', 'b', 'b'])).toEqual([['b', 2], ['a', 1]]);
    expect(yearsOf([2025, 0, 2026, 2025])).toEqual([2026, 2025]);
  });
});

describe('chapters', () => {
  it('formats and reads times', () => {
    expect(formatSeconds(65.9)).toBe('01:05');
    expect(formatSeconds(3723)).toBe('1:02:03');
    expect(parseLength('1:02:03')).toBe(3723);
    expect(parseLength('')).toBe(0);
  });
  it('finds the chapter being played', () => {
    const chapters = [{ start: 0, title: 'A' }, { start: 60, title: 'B' }];
    expect(chapterAt(chapters, 59)).toBe(0);
    expect(chapterAt(chapters, 60)).toBe(1);
    expect(chapterAt([], 5)).toBe(-1);
  });
});
