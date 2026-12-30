import { useEffect, useRef, useState } from 'preact/hooks';
import { GoTop } from '../../app/GoTop';
import { Icon } from '../../app/icons';
import { Overlay } from '../../app/Overlay';
import { share } from '../../app/share';
import { articleNumber, isTamil, useArticles, type Article } from '../../data/content';
import './reader.css';

const SIZES = [1, 1.12, 1.24, 0.9];

export function ArticleReader({ number, onClose }: { number: string; onClose: () => void }) {
  const article = useArticles().find((a) => articleNumber(a) === number);
  const [html, setHtml] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [size, setSize] = useState(0);
  const [showGoTop, setShowGoTop] = useState(false);
  const page = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let open = true;
    fetch(`./data/articles/${encodeURIComponent(number)}.html`)
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error(String(res.status)))))
      // A server may answer with the app's own page when a file is missing.
      .then((text) => (/^\s*<!doctype/i.test(text) ? Promise.reject(new Error('missing')) : text))
      .then(
        (text) => open && setHtml(text),
        () => open && setFailed(true),
      );
    return () => {
      open = false;
    };
  }, [number]);

  return (
    <Overlay label={article?.title ?? 'Article'} class="reader" onClose={onClose}>
      <div class="reader__bar">
        <button type="button" class="icon-button" aria-label="Back" onClick={onClose}>
          <Icon name="back" />
        </button>
        <span class="title-small">Pilgrim Echoes</span>
        <button type="button" class="icon-button reader__size" aria-label="Change text size" onClick={() => setSize((size + 1) % SIZES.length)}>
          <Icon name="textSize" />
        </button>
        {article && (
          <>
            <button type="button" class="icon-button" aria-label="Share" onClick={() => shareArticle(article)}>
              <Icon name="share" />
            </button>
            <a class="icon-button reader__outside" aria-label="Open on the blog" href={article.webUrl} target="_blank" rel="noopener">
              <Icon name="openOutside" />
            </a>
          </>
        )}
      </div>
      <div class={html === null && !failed ? 'reader__line reader__line--loading' : 'reader__line'} />
      <div ref={page} class="reader__page" onScroll={(e) => setShowGoTop(e.currentTarget.scrollTop > 320)}>
        {article && (
          <article class={isTamil(article) ? 'reader__wrap reader__wrap--tamil' : 'reader__wrap'} style={{ '--reader-scale': SIZES[size] }}>
            <p class="reader__meta">PILGRIM ECHOES • {article.readTimeMinutes} MIN READ</p>
            <h1>{article.title}</h1>
            <p class="reader__byline">
              By {article.author}
              <span>{article.publishedDate}</span>
            </p>
            {/* Safe: scripts/clean-article.mjs rebuilt this from a fixed list of tags. */}
            {html !== null && <div class="reader__body" dangerouslySetInnerHTML={{ __html: html }} />}
            {failed && (
              <div class="reader__body">
                <p>{article.summary}</p>
                <p class="reader__offline">Connect to the internet once to load and cache the full article.</p>
              </div>
            )}
          </article>
        )}
      </div>
      <GoTop visible={showGoTop} onClick={() => page.current?.scrollTo({ top: 0, behavior: 'smooth' })} />
    </Overlay>
  );
}

function shareArticle({ title, webUrl }: Article) {
  void share(title, `${title}\n${webUrl}\n\nShared from Pilgrim Echoes via Life Giving Gospel Centre App`);
}
