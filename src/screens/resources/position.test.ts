import { expect, it } from 'vitest';
import { neighbour } from './position';

it('moves between chapters and across books', () => {
  const books = [
    { name: 'A', chapters: [['x'], ['x']] },
    { name: 'B', chapters: [['x']] },
  ];
  expect(neighbour(books, { book: 0, chapter: 1 }, -1)).toBeNull();
  expect(neighbour(books, { book: 0, chapter: 1 }, 1)).toEqual({ book: 0, chapter: 2 });
  expect(neighbour(books, { book: 0, chapter: 2 }, 1)).toEqual({ book: 1, chapter: 1 });
  expect(neighbour(books, { book: 1, chapter: 1 }, -1)).toEqual({ book: 0, chapter: 2 });
  expect(neighbour(books, { book: 1, chapter: 1 }, 1)).toBeNull();
});
