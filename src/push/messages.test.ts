import { expect, it, vi } from 'vitest';

vi.mock('./push', () => ({ pushOffered: () => true }));

it('shows the red dot only for messages newer than the last one seen', async () => {
  const { hasUnread } = await import('./messages');
  const message = { id: 'a', title: 'T', body: 'B', at: 100 };
  expect(hasUnread([], 0)).toBe(false);
  expect(hasUnread([message], 0)).toBe(true);
  expect(hasUnread([message], 100)).toBe(false);
});
