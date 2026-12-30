import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Icon } from '../../app/icons';
import { share } from '../../app/share';
import type { VerseList } from '../../data/pick-verse';
import { loadEsv, loadVerses, plainKjv, savedEsv, verseFor, type Verse } from '../../data/verse-of-the-day';

export function VerseCard() {
  const [today, setToday] = useState(() => new Date());
  const [tamil, setTamil] = useState(false);
  const [esv, setEsv] = useState(savedEsv);
  const [list, setList] = useState<VerseList<Verse> | null>(null);

  // An installed app can stay open overnight, so check the date when it is shown again.
  useEffect(() => {
    const getEsv = () => loadEsv().then(setEsv, () => setEsv((old) => old ?? {}));
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      setToday(new Date());
      void getEsv();
    };
    void getEsv();
    loadVerses().then(setList, console.warn);
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, []);

  const verse = useMemo(() => list && verseFor(list, today), [list, today]);
  const inEsv = verse ? esv?.[verse.id] : undefined;
  // Empty for a moment on the very first opening, until it is known whether the ESV text is there.
  const words = !verse ? '' : tamil ? verse.ta : (inEsv ?? (esv ? plainKjv(verse.kjv) : ''));
  const text = words && `"${words}"`;
  const ref = !verse ? '' : tamil ? `${verse.refTa} OV` : `${verse.refEn} ${inEsv ? 'ESV' : 'KJV'}`;

  // Tamil words are never broken, so a very long word on a narrow phone needs smaller letters.
  const box = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    const p = box.current!;
    const fit = () => {
      p.style.fontSize = '';
      if (p.scrollWidth > p.clientWidth) {
        const size = parseFloat(getComputedStyle(p).fontSize);
        p.style.fontSize = `${Math.floor((size * p.clientWidth * 9.9) / p.scrollWidth) / 10}px`;
      }
    };
    fit();
    void document.fonts.ready.then(fit);
    // Also when the phone is turned or the text size changes.
    const watch = new ResizeObserver(fit);
    watch.observe(p);
    return () => watch.disconnect();
  }, [text]);

  const onShare = () => share(`Verse of the Day • ${ref}`, `${text}\n— ${ref}\n\nLife Giving Gospel Centre`);

  return (
    <section class="verse" lang={tamil ? 'ta' : 'en'}>
      <div class="verse__top">
        <h2 class="label-small">{tamil ? 'இன்றைய வசனம்' : 'VERSE OF THE DAY'}</h2>
        <button type="button" class="verse__lang" aria-label="Change language" onClick={() => setTamil(!tamil)}>
          {tamil ? 'தமிழ்' : 'EN'}
        </button>
        <button type="button" class="verse__share" aria-label="Share" onClick={onShare}>
          <Icon name="share" />
        </button>
      </div>
      <p ref={box} class={tamil ? 'verse__text verse__text--ta' : 'verse__text'}>{text}</p>
      <p class="verse__ref label-medium">
        {inEsv && !tamil ? (
          <a href="https://www.esv.org" target="_blank" rel="noopener">
            {ref}
          </a>
        ) : (
          ref
        )}
      </p>
    </section>
  );
}
