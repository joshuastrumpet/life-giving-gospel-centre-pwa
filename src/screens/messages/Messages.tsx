import { useEffect, useState } from 'preact/hooks';
import { Dialog } from '../../app/Dialog';
import { Icon } from '../../app/icons';
import { Overlay } from '../../app/Overlay';
import { clearMessages, markSeen, refreshMessages, sentAt, tidyNotifications, useMessages } from '../../push/messages';
import './messages.css';

/** Opened from the bell. Shows every message in full. */
export function Messages({ onClose }: { onClose: () => void }) {
  const { all, messages } = useMessages();
  const [asking, setAsking] = useState(false);
  const [state, setState] = useState<'loading' | 'done' | 'offline'>('loading');
  useEffect(() => {
    refreshMessages().then(
      () => setState('done'),
      () => setState('offline'),
    );
  }, []);
  useEffect(() => {
    markSeen();
    tidyNotifications().catch(() => {});
  }, [all]);

  return (
    <Overlay label="Notifications" class="messages" onClose={onClose}>
      <header class="editions__bar">
        <button type="button" class="icon-button" aria-label="Back" onClick={onClose}>
          <Icon name="back" />
        </button>
        <h1 class="title-large">Notifications</h1>
        {messages.length > 0 && (
          <button type="button" class="messages__clear label-large" onClick={() => setAsking(true)}>
            Clear all
          </button>
        )}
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
          <p class="messages__note body-medium">{state === 'loading' ? 'Please wait…' : all.length > 0 ? 'No new messages.' : 'No messages yet.'}</p>
        )}
      </div>
      {asking && (
        <Dialog
          label="Clear all messages"
          onClosed={() => setAsking(false)}
          title={<h2 class="title-medium">Clear all messages on this phone?</h2>}
          closeLabel="Cancel"
          actions={(close) => (
            <button
              type="button"
              class="label-large"
              onClick={() => {
                clearMessages();
                close();
              }}
            >
              Clear
            </button>
          )}
        >
          <p class="body-medium">You cannot bring them back. New messages will still come.</p>
          <p class="body-small" lang="ta">
            அழித்த செய்திகளை மீண்டும் பெற முடியாது. புதிய செய்திகள் தொடர்ந்து வரும்.
          </p>
        </Dialog>
      )}
    </Overlay>
  );
}
