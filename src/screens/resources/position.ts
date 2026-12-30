import type { Book } from './editions';

export interface Position {
  book: number;
  chapter: number;
  /** Verse to scroll to. */
  verse?: number;
}

/** The chapter before (-1) or after (1), across books; null at either end of the Bible. */
export function neighbour(books: Book[], { book, chapter }: Position, step: 1 | -1): Position | null {
  const next = chapter + step;
  if (next >= 1 && next <= books[book].chapters.length) return { book, chapter: next };
  const other = books[book + step];
  return other ? { book: book + step, chapter: step === 1 ? 1 : other.chapters.length } : null;
}
