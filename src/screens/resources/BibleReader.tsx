import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { GoTop } from '../../app/GoTop';
import { Icon } from '../../app/icons';
import { Overlay } from '../../app/Overlay';
import { EDITIONS, loadBooks, type Book } from './editions';
import { BookPicker } from './BookPicker';
import { neighbour, type Position } from './position';

const SWIPE = 110;

/** As in printed Bibles: words in [ ] are in italics. The paragraph marks (¶) are not shown. */
function KjvText({ text }: { text: string }) {
  const parts = text.replace(/^¶\s*/, '').split(/[[\]]/);
  return <>{parts.map((part, i) => (i % 2 ? <i key={i}>{part}</i> : part))}</>;
}

export function BibleReader({ id, onClose }: { id: string; onClose: () => void }) {
  const edition = EDITIONS.find((e) => e.id === id);
  const [books, setBooks] = useState<Book[] | null>(null);
  const [at, setAt] = useState<Position>({ book: 0, chapter: 1 });
  const [picking, setPicking] = useState(false);
  const [showGoTop, setShowGoTop] = useState(false);
  const page = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    // Not downloaded (or removed): nothing to read here.
    loadBooks(id).then((b) => (b ? setBooks(b) : onClose()), onClose);
  }, [id]);

  useLayoutEffect(() => {
    const el = page.current;
    if (!el) return;
    const verse = at.verse && at.verse > 1 ? el.querySelector<HTMLElement>(`[data-verse="${at.verse}"]`) : null;
    el.scrollTop = verse ? verse.offsetTop - 6 : 0;
  }, [at, books]);

  const book = books?.[at.book];
  const previous = books && neighbour(books, at, -1);
  const next = books && neighbour(books, at, 1);
  const place = `${book?.name ?? 'Loading'} ${at.chapter}`;

  const onScroll = () => {
    const el = page.current!;
    const fourth = el.querySelector<HTMLElement>('[data-verse="4"]');
    setShowGoTop(!!fourth && el.scrollTop >= fourth.offsetTop);
  };
  const onPointerUp = (e: PointerEvent) => {
    const from = start.current;
    start.current = null;
    if (!from || Math.abs(e.clientX - from.x) < Math.abs(e.clientY - from.y)) return;
    if (e.clientX - from.x > SWIPE && previous) setAt(previous);
    if (e.clientX - from.x < -SWIPE && next) setAt(next);
  };

  return (
    <Overlay label={edition?.title ?? 'Bible'} class="bible" onClose={onClose}>
      <button type="button" class="bible__back" aria-label="Back" onClick={onClose}>
        <Icon name="back" />
      </button>
      <div
        ref={page}
        class={edition?.language === 'ta' ? 'bible__page bible__page--tamil' : 'bible__page'}
        lang={edition?.language}
        onScroll={onScroll}
        onPointerDown={(e) => (start.current = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY })}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (start.current = null)}
      >
        {book ? (
          <>
            <h1>{place}</h1>
            {book.chapters[at.chapter - 1].map((text, i) => (
              <p key={i} data-verse={i + 1}>
                <b>{i + 1}</b> {id === 'kjv' ? <KjvText text={text} /> : text}
              </p>
            ))}
            <footer lang="en">
              <strong class="label-medium">{edition?.title}</strong>
              <span class="body-small">{edition?.notice}</span>
            </footer>
          </>
        ) : (
          <div class="loading-line" />
        )}
      </div>
      <GoTop visible={showGoTop} onClick={() => page.current?.scrollTo({ top: 0, behavior: 'smooth' })} />
      <nav class="bible__nav" aria-label="Chapter">
        <button type="button" aria-label="Previous chapter" disabled={!previous} onClick={() => previous && setAt(previous)}>
          <Icon name="left" />
        </button>
        <button type="button" class="bible__place title-small" disabled={!books} onClick={() => setPicking(true)}>
          <span class="clamp-1">{place}</span>
          <Icon name="dropdown" />
        </button>
        <button type="button" aria-label="Next chapter" disabled={!next} onClick={() => next && setAt(next)}>
          <Icon name="right" />
        </button>
      </nav>
      {picking && books && <BookPicker books={books} current={at.book} onPick={setAt} onClosed={() => setPicking(false)} />}
    </Overlay>
  );
}
