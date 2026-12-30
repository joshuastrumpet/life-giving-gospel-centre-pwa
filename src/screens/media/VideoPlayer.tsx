import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon } from '../../app/icons';
import { useOnline } from '../../app/online';
import { Overlay } from '../../app/Overlay';
import { share } from '../../app/share';
import { dateLabel, SPEAKER, useChapters, useVideos, watchUrl } from '../../data/content';
import { chapterAt, formatSeconds, parseLength, type Chapter } from './chapters';
import { connectPlayer, type Progress } from './player-channel';
import { SeekBar } from './SeekBar';
import './player.css';

const LANDSCAPE = '(orientation: landscape) and (max-height: 540px)';

function useLandscapePhone() {
  const [matches, setMatches] = useState(() => matchMedia(LANDSCAPE).matches);
  useEffect(() => {
    const query = matchMedia(LANDSCAPE);
    const onChange = () => setMatches(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return matches;
}

export function VideoPlayer({ id, onClose }: { id: string; onClose: () => void }) {
  const video = useVideos().find((v) => v.id === id);
  const chapters = useChapters(id);
  const online = useOnline();
  const landscape = useLandscapePhone();
  const [expanded, setExpanded] = useState(false);
  const [showSeekBar, setShowSeekBar] = useState(true);
  const [showChapters, setShowChapters] = useState(false);
  const [progress, setProgress] = useState<Progress>({ time: 0, duration: 0 });
  const frame = useRef<HTMLIFrameElement>(null);
  const player = useRef<ReturnType<typeof connectPlayer>>(undefined);
  const full = landscape || expanded;

  useEffect(() => {
    player.current = connectPlayer(frame.current!, setProgress);
    return () => player.current?.disconnect();
  }, []);
  useEffect(() => {
    if (!full) setShowChapters(false);
  }, [full]);

  const title = video?.title ?? 'Video';
  const url = watchUrl(id);
  const duration = progress.duration || parseLength(video?.duration ?? '');
  const seek = (seconds: number) => player.current?.seek(seconds);
  const seekBar = <SeekBar chapters={chapters} time={progress.time} duration={duration} onSeek={seek} />;
  const chapterList = <ChapterList chapters={chapters} active={chapterAt(chapters, progress.time)} onSeek={seek} />;

  // The video frame keeps its place in the page in both layouts; moving it would restart the video.
  return (
    <Overlay label={title} class={full ? 'player player--full' : 'player'} onClose={onClose}>
      <div class="player__bar">
        <span class="player__now label-large">Now Playing</span>
        {full && chapters.length > 0 && (
          <button type="button" class="player__pill label-medium" aria-expanded={showChapters} onClick={() => setShowChapters(!showChapters)}>
            <Icon name="list" />
            Chapters
          </button>
        )}
        {full && (
          <button type="button" class="player__pill label-medium" onClick={() => setShowSeekBar(!showSeekBar)}>
            {showSeekBar ? 'Hide Bar' : 'Seek Bar'}
          </button>
        )}
        {!landscape && (
          <button type="button" class="icon-button" aria-label={full ? 'Exit full screen' : 'Full screen'} onClick={() => setExpanded(!expanded)}>
            <Icon name={full ? 'shrink' : 'expand'} />
          </button>
        )}
        <button type="button" class="icon-button" aria-label="Close" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>

      <div class="player__video">
        <iframe
          ref={frame}
          title={title}
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&playsinline=1&rel=0&fs=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          referrerpolicy="strict-origin-when-cross-origin"
        />
      </div>

      {!online && <p class="player__offline body-small">You are offline. Connect to the internet to watch.</p>}
      {(!full || showSeekBar) && <div class="player__seek">{seekBar}</div>}
      {full && showChapters && <div class="player__drawer">{chapterList}</div>}

      {!full && (
        <div class="player__details">
          <div class="player__info">
            <h1 class="serif">{title}</h1>
            {video && (
              <p class="body-small">
                {SPEAKER} • {dateLabel(video)}
              </p>
            )}
          </div>
          <div class="player__actions">
            <button
              type="button"
              class="label-large"
              onClick={() => share(title, `${title}\n${url}\n\nShared via Life Giving Gospel Centre App`)}
            >
              <Icon name="share" />
              Share
            </button>
            <a class="label-large" href={url} target="_blank" rel="noopener">
              <Icon name="openOutside" />
              YouTube
            </a>
          </div>
          {chapters.length > 0 && chapterList}
        </div>
      )}
    </Overlay>
  );
}

function ChapterList(props: { chapters: Chapter[]; active: number; onSeek: (seconds: number) => void }) {
  return (
    <div class="chapters">
      <h2 class="title-small strong">Chapters ({props.chapters.length})</h2>
      <ol>
        {props.chapters.map((c, i) => (
          <li key={c.start}>
            <button type="button" aria-current={i === props.active || undefined} onClick={() => props.onSeek(c.start)}>
              <span class="chapters__time label-small">{formatSeconds(c.start)}</span>
              <span class="body-medium clamp-2">{c.title}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
