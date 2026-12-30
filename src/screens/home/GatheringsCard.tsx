import { useState } from 'preact/hooks';
import { Icon } from '../../app/icons';
import { ASSEMBLIES, WHATSAPP_URL } from '../../data/church';

export function GatheringsCard({ onWatch }: { onWatch: () => void }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(0);
  const assembly = ASSEMBLIES[selected];

  return (
    <section class="gatherings">
      <button type="button" class="gatherings__head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span class="gatherings__icon">
          <Icon name="event" />
        </span>
        <span class="gatherings__titles">
          <span class="title-small strong">Church Gatherings & Timings</span>
          <span class="body-small faded">{open ? `${assembly.name} (${assembly.area})` : assembly.summary}</span>
        </span>
        <Icon name="down" class={open ? 'gatherings__arrow gatherings__arrow--open' : 'gatherings__arrow'} />
      </button>

      <div class={open ? 'fold fold--open' : 'fold'}>
        <div class="fold__inner">
          <div class="gatherings__body">
            <div class="segmented">
              {ASSEMBLIES.map((a, i) => (
                <button key={a.tab} type="button" class="label-small" aria-pressed={i === selected} onClick={() => setSelected(i)}>
                  {a.tab}
                </button>
              ))}
            </div>

            <div class="schedule">
              <div class="schedule__head">
                <h3 class="title-small strong">{assembly.name}</h3>
                <span class="schedule__area">{assembly.area}, Chennai</span>
              </div>
              {assembly.meetings.map((m) => (
                <div key={m.day} class="schedule__item">
                  <div class="schedule__when">
                    <span class="label-medium strong">{m.day}</span>
                    <span class="label-small strong">{m.time}</span>
                  </div>
                  <p class="body-medium">{m.title}</p>
                  <p class="body-small faded">{m.description}</p>
                </div>
              ))}
            </div>

            <div class="gatherings__actions">
              <a class="button button--outlined label-medium" href={WHATSAPP_URL} target="_blank" rel="noopener">
                WhatsApp Contact
              </a>
              <button type="button" class="button button--filled label-medium" onClick={onWatch}>
                <Icon name="play" /> Watch Online
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
