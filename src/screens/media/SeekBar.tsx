import { useState } from 'preact/hooks';
import { chapterAt, formatSeconds, type Chapter } from './chapters';

interface Props {
  chapters: Chapter[];
  time: number;
  duration: number;
  onSeek: (seconds: number) => void;
}

/** The time line, split into chapters. Tap or drag to move in the video. */
export function SeekBar({ chapters, time, duration, onSeek }: Props) {
  const [dragged, setDragged] = useState<number | null>(null);
  const now = Math.min(dragged ?? time, duration || Infinity);
  const active = chapterAt(chapters, now);
  const title = chapters[active]?.title ?? '';
  const starts = chapters.length ? [0, ...chapters.slice(1).map((c) => c.start)].filter((s) => s < duration || s === 0) : [0];

  const secondsAt = (e: PointerEvent) => {
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)) * duration;
  };
  const finish = () => {
    if (dragged !== null) onSeek(dragged);
    setDragged(null);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -5, ArrowRight: 5, PageDown: -60, PageUp: 60 }[e.key];
    if (!step || !duration) return;
    e.preventDefault();
    onSeek(Math.min(duration, Math.max(0, time + step)));
  };

  return (
    <div class="seek">
      <div class="seek__top">
        <span class="label-medium clamp-1">{title}</span>
        <span class="seek__time label-small">
          {formatSeconds(now)} / {formatSeconds(duration)}
        </span>
      </div>
      <div
        class={`seek__bar${dragged !== null ? ' seek__bar--dragging' : ''}`}
        role="slider"
        tabIndex={0}
        aria-label="Position in the video"
        aria-valuemin={0}
        aria-valuemax={Math.floor(duration)}
        aria-valuenow={Math.floor(now)}
        aria-valuetext={`${formatSeconds(now)}${title && `, ${title}`}`}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          if (!duration) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragged(secondsAt(e));
        }}
        onPointerMove={(e) => dragged !== null && setDragged(secondsAt(e))}
        onPointerUp={finish}
        onPointerCancel={() => setDragged(null)}
      >
        {starts.map((start, i) => {
          const length = (starts[i + 1] ?? duration) - start;
          const filled = length > 0 ? Math.min(1, Math.max(0, (now - start) / length)) : 0;
          return (
            <span key={start} class={i === active ? 'seek__part seek__part--active' : 'seek__part'} style={{ flexGrow: length || 1 }}>
              <span style={{ width: `${filled * 100}%` }} />
            </span>
          );
        })}
        <span class="seek__thumb" style={{ left: `${duration ? (now / duration) * 100 : 0}%` }} />
      </div>
    </div>
  );
}
