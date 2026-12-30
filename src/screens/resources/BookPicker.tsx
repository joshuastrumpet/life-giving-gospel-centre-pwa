import { useState } from 'preact/hooks';
import { Dialog } from '../../app/Dialog';
import type { Book } from './editions';
import type { Position } from './position';

interface Props {
  books: Book[];
  current: number;
  onPick: (to: Position) => void;
  onClosed: () => void;
}

/** Book, then chapter, then verse. */
export function BookPicker({ books, current, onPick, onClosed }: Props) {
  const [book, setBook] = useState<number | null>(null);
  const [chapter, setChapter] = useState<number | null>(null);
  const name = book === null ? '' : books[book].name;
  const title = book === null ? 'Select Book' : chapter === null ? `${name} • Chapter` : `${name} ${chapter} • Verse`;

  return (
    <Dialog
      label={title}
      onClosed={onClosed}
      title={<h2 class="title-medium">{title}</h2>}
      actions={
        book !== null && (
          <button type="button" class="label-large" onClick={() => (chapter === null ? setBook(null) : setChapter(null))}>
            {chapter === null ? 'Books' : 'Chapters'}
          </button>
        )
      }
    >
      {(close) => {
        const pick = (verse: number) => {
          onPick({ book: book!, chapter: chapter!, verse });
          close();
        };
        if (book === null) {
          return (
            <ul class="books">
              {books.map((b, i) => (
                <li key={i}>
                  <button type="button" aria-current={i === current || undefined} onClick={() => setBook(i)}>
                    <span class="body-medium">{b.name}</span>
                    <span class="label-small">{b.chapters.length} ch</span>
                  </button>
                </li>
              ))}
            </ul>
          );
        }
        if (chapter === null) return <Numbers key="chapters" count={books[book].chapters.length} name="Chapter" onPick={setChapter} />;
        return (
          <>
            <button type="button" class="open-chapter label-large" onClick={() => pick(1)}>
              Open Chapter {chapter} (Verse 1)
            </button>
            <Numbers key="verses" count={books[book].chapters[chapter - 1].length} name="Verse" onPick={pick} />
          </>
        );
      }}
    </Dialog>
  );
}

function Numbers({ count, name, onPick }: { count: number; name: string; onPick: (n: number) => void }) {
  return (
    <div class="numbers">
      {Array.from({ length: count }, (_, i) => (
        <button key={i} type="button" class="label-medium" aria-label={`${name} ${i + 1}`} onClick={() => onPick(i + 1)}>
          {i + 1}
        </button>
      ))}
    </div>
  );
}
