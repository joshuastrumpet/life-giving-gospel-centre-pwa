import { Icon } from '../../app/icons';
import { Overlay } from '../../app/Overlay';
import { MenuButton } from '../media/Menu';
import { download, EDITIONS, remove, useDownloads, type DownloadState, type Edition } from './editions';

interface Props {
  language: string;
  onClose: () => void;
  onOpen: (id: string) => void;
}

export function BibleEditions({ language, onClose, onOpen }: Props) {
  const stateOf = useDownloads();
  const title = language === 'ta' ? 'தமிழ் வேதாகமம்' : 'English Bibles';
  return (
    <Overlay label={title} class="editions" onClose={onClose}>
      <header class="editions__bar">
        <button type="button" class="icon-button" aria-label="Back" onClick={onClose}>
          <Icon name="back" />
        </button>
        <h1 class="title-large">{title}</h1>
      </header>
      <div class="editions__list">
        <p class="editions__hint body-small">Download an edition for 100% offline reading.</p>
        <ul>
          {EDITIONS.filter((e) => e.language === (language === 'ta' ? 'ta' : 'en')).map((e) => (
            <EditionRow key={e.id} edition={e} state={stateOf(e.id)} onOpen={() => onOpen(e.id)} />
          ))}
        </ul>
      </div>
    </Overlay>
  );
}

function EditionRow({ edition, state, onOpen }: { edition: Edition; state: DownloadState; onOpen: () => void }) {
  const progress = typeof state === 'object' && 'progress' in state ? Math.round(state.progress * 100) : null;
  const error = typeof state === 'object' && 'error' in state ? state.error : null;
  return (
    <li class="edition">
      <div class="edition__text">
        <h2 class="title-medium">{edition.title}</h2>
        <p class="edition__sub body-small">{edition.subtitle}</p>
        <p class="edition__info label-small">
          <span>{edition.license}</span>
          {state === 'saved' ? 'Offline ready' : edition.size}
        </p>
        {error && (
          <p class="edition__error label-small" role="alert">
            {error}
          </p>
        )}
      </div>
      {(state === 'none' || error) && (
        <button type="button" class="edition__download label-medium" aria-label={`Download ${edition.title}`} onClick={() => download(edition)}>
          <Icon name="download" />
          {error ? 'Retry' : 'Download'}
        </button>
      )}
      {progress !== null && (
        <span class="edition__progress label-medium" role="progressbar" aria-valuenow={progress} aria-label={`Downloading ${edition.title}`}>
          <span style={{ '--done': `${progress}%` }} />
          {progress}%
        </span>
      )}
      {state === 'saved' && (
        <>
          <button type="button" class="edition__open label-medium" aria-label={`Open ${edition.title}`} onClick={onOpen}>
            Open
          </button>
          <MenuButton label={`More options for ${edition.title}`} options={[{ value: 'remove', label: 'Remove download' }]} onSelect={() => remove(edition)} />
        </>
      )}
    </li>
  );
}
