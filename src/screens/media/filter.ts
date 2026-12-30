/** What the user picked above a list. null means "all". */
export interface Filters {
  group: string | null;
  year: number | null;
  tag: string | null;
  newestFirst: boolean;
  query: string;
}
export const NO_FILTERS: Filters = { group: null, year: null, tag: null, newestFirst: true, query: '' };

export const isUnfiltered = (f: Filters) =>
  f.group === null && f.year === null && f.tag === null && f.newestFirst && f.query.trim() === '';

/** How to read the filterable parts of a video or an article. */
export interface Reader<T> {
  group: (item: T) => string;
  year: (item: T) => number;
  tags: (item: T) => string[];
  searchText: (item: T) => string[];
}

/** The lists arrive newest first. */
export function applyFilters<T>(items: T[], f: Filters, read: Reader<T>): T[] {
  const q = f.query.trim().toLowerCase();
  const found = items.filter(
    (item) =>
      (f.group === null || read.group(item) === f.group) &&
      (f.year === null || read.year(item) === f.year) &&
      (f.tag === null || read.tags(item).includes(f.tag)) &&
      (!q || read.searchText(item).some((text) => text.toLowerCase().includes(q))),
  );
  return f.newestFirst ? found : found.reverse();
}

/** Counts each value, most common first; equal counts keep the list's order. */
export function countBy(values: string[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
}

export const yearsOf = (years: number[]) => [...new Set(years)].filter((y) => y > 2000).sort((a, b) => b - a);
