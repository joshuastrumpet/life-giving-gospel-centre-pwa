import { Icon, TabIcon } from '../../app/icons';
import { MINISTRY_APPS } from './ministry-apps';
import './apps.css';

export function Apps({ onOpen }: { onOpen: (id: string) => void }) {
  return (
    <div class="apps">
      <header class="apps__head">
        <span class="apps__round">
          <TabIcon tab="apps" />
        </span>
        <div>
          <h1 class="title-medium">
            Ministry Apps Suite <span class="apps__count label-small">3 Apps</span>
          </h1>
          <p class="body-small">Complete interactive tools for study, prayer & family</p>
        </div>
      </header>

      {MINISTRY_APPS.map((app) => (
        <section
          key={app.id}
          class="app-card"
          style={{ '--fill-light': app.fill[0], '--fill-dark': app.fill[1], '--accent-light': app.accent[0], '--accent-dark': app.accent[1] }}
          onClick={(e) => !(e.target as HTMLElement).closest('a') && onOpen(app.id)}
        >
          <div class="app-card__head">
            <img src={`./images/${app.icon}.webp`} alt="" width="48" height="48" />
            <div>
              <h2 class="title-medium">{app.title}</h2>
              <p class="app-card__sub body-small">{app.subtitle}</p>
            </div>
          </div>
          <p class="app-card__text body-medium">{app.description}</p>
          <ul class="app-card__badges">
            {app.badges.map((b) => (
              <li key={b} class="label-small">
                {b}
              </li>
            ))}
          </ul>
          <div class="app-card__actions">
            <button type="button" class="label-large">
              {app.action}
              <Icon name="next" />
            </button>
            <a class="label-large" href={app.web} target="_blank" rel="noopener" aria-label={`${app.title}: open on the web`}>
              Web
              <Icon name="openOutside" />
            </a>
          </div>
        </section>
      ))}
    </div>
  );
}
