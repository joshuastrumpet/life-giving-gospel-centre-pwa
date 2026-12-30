import { useEffect, useState } from 'preact/hooks';
import { Icon } from '../../app/icons';
import { Overlay } from '../../app/Overlay';
import { markSeen, refreshMessages, sentAt, useMessages } from '../../push/messages';
import './messages.css';

/** Opened from the bell. Shows every message in full. */
export function Messages({ onClose }: { onClose: () => void }) {
  const { messages } = useMessages();
  const [state, setState] = useState<'loading' | 'done' | 'offline'>('loading');
  useEffect(() => {
    refreshMessages().then(
      () => setState('done'),
      () => setState('offline'),
    );
  }, []);
  useEffect(markSeen, [messages]);

  return (
    <Overlay label="Notifications" class="messages" onClose={onClose}>
      <header class="editions__bar">
        <button type="button" class="icon-button" aria-label="Back" onClick={onClose}>
          <Icon name="back" />
        </button>
        <h1 class="title-large">Notifications</h1>
      </header>
      <div class="messages__page">
        {state === 'offline' && (
          <p class="messages__note body-medium" role="status">
            Could not get new messages. Check your internet.
          </p>
        )}
        {messages.map((m) => (
          <article key={m.id} class="messages__card">
            <p class="body-small faded">{sentAt(m.at)}</p>
            <h2 class="title-medium">{m.title}</h2>
            <p class="messages__body body-medium">{m.body}</p>
          </article>
        ))}
        {messages.length === 0 && state !== 'offline' && (
          <p class="messages__note body-medium">{state === 'loading' ? 'Please wait…' : 'No messages yet.'}</p>
        )}
      </div>
    </Overlay>
  );
}
