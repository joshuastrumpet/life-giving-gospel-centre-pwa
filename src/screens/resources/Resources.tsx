import { Icon } from '../../app/icons';
import type { Language } from './editions';
import './resources.css';

const ROWS: { id: Language; title: string; subtitle: string; letter: string }[] = [
  { id: 'en', title: 'English', subtitle: 'Bible editions', letter: 'A' },
  { id: 'ta', title: 'தமிழ்', subtitle: 'வேதாகமப் பதிப்புகள்', letter: 'அ' },
];

export function Resources({ onOpen }: { onOpen: (language: Language) => void }) {
  return (
    <div class="resources">
      <h1 class="headline-medium">Resources</h1>
      <p class="resources__intro body-medium">Scripture and study resources.</p>
      <h2 class="title-medium">Bible Library</h2>
      <p class="resources__hint body-small">Choose a language to explore Bible editions.</p>
      <ul>
        {ROWS.map((r) => (
          <li key={r.id}>
            <button type="button" class="language" onClick={() => onOpen(r.id)}>
              <span class={r.id === 'en' ? 'language__letter serif' : 'language__letter'} aria-hidden="true">
                {r.letter}
              </span>
              <span class="language__text" lang={r.id}>
                <span class="title-medium">{r.title}</span>
                <span class="body-small">{r.subtitle}</span>
              </span>
              <Icon name="right" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
