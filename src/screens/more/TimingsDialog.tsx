import { useState } from 'preact/hooks';
import { Dialog } from '../../app/Dialog';
import { Icon } from '../../app/icons';
import { ASSEMBLIES } from '../../data/church';
import { PopupTitle } from './More';

const SUBTITLES = ['Neelankarai Assembly (ECR)', 'Kannagi Nagar Assembly (OMR)'];

export function TimingsDialog({ onClosed }: { onClosed: () => void }) {
  const [selected, setSelected] = useState(0);
  const assembly = ASSEMBLIES[selected];
  return (
    <Dialog
      label="Assemblies & Timings"
      onClosed={onClosed}
      title={
        <PopupTitle
          icon="clock"
          title="Assemblies & Timings"
          text={SUBTITLES[selected]}
          class={selected === 0 ? 'popup-title__violet' : 'popup-title__second'}
        />
      }
    >
      <div class="timings">
        <div class="timings__tabs">
          {ASSEMBLIES.map((a, i) => (
            <button key={a.tab} type="button" class="label-small" aria-pressed={i === selected} onClick={() => setSelected(i)}>
              {a.tab}
            </button>
          ))}
        </div>
        <div class="timings__card">
          <div class="timings__head">
            <h3 class="title-small">{assembly.name}</h3>
            <span class="pill label-small">{assembly.area}</span>
          </div>
          <ul>
            {assembly.meetings.map((m) => (
              <li key={m.id}>
                <span class="timings__what">
                  <strong class="body-medium">{m.title}</strong>
                  <span class="body-small">{m.day}</span>
                </span>
                <span class="pill label-small">{m.time}</span>
                <a
                  href={`./calendar/${m.id}.ics`}
                  target="_blank"
                  rel="noopener"
                  aria-label={`Add ${m.title}, ${m.day}, ${m.time}, to your calendar`}
                >
                  <Icon name="event" />
                </a>
              </li>
            ))}
          </ul>
          <p class="timings__hint body-small">
            <Icon name="event" /> Tap to add a weekly reminder to your calendar.
          </p>
        </div>
      </div>
    </Dialog>
  );
}
