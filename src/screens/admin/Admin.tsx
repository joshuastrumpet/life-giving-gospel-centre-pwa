import { startAuthentication, startRegistration, WebAuthnError } from '@simplewebauthn/browser';
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Icon } from '../../app/icons';
import { Overlay } from '../../app/Overlay';
import { askHelper, HelperError } from '../../push/helper';
import { refreshMessages, sentAt, setMessages, useMessages, type ChurchMessage } from '../../push/messages';
import { phoneId } from '../../push/push';
import { idToken, isSignedIn, LoginError, sendPasswordReset, signIn, signOut } from './login';
import './admin.css';

type Step = 'loading' | 'login' | 'setup' | 'write' | 'sent' | 'trouble';

const MESSAGES: Record<string, string> = {
  offline: 'No connection. Check your internet and try again.',
  locked: 'Too many tries. Please wait and try again later.',
  'wrong-code': 'That setup code is not right.',
  'not-verified': 'Your Face ID or fingerprint could not be confirmed. Nothing was sent.',
  expired: 'That took too long. Nothing was sent. Please try again.',
  'not-admin': 'This account cannot send messages. Please log in again.',
  cancelled: 'Cancelled. Nothing was sent.',
  unclear: 'The connection was lost while sending. The message may have gone out, so check your phone before you send it again.',
  'phone-off': 'Turn on notifications on this phone first (More → Notifications).',
};
const LOGIN_MESSAGES: Record<string, string> = {
  offline: MESSAGES.offline,
  USER_DISABLED: 'This account has been switched off.',
};

function explain(e: unknown): string {
  if (e instanceof LoginError) {
    if (e.message.startsWith('TOO_MANY')) return MESSAGES.locked;
    return LOGIN_MESSAGES[e.message] ?? 'The email or password is not right.';
  }
  if (e instanceof HelperError) return MESSAGES[e.code] ?? 'Something went wrong. Nothing was sent. Please try again.';
  if (e instanceof WebAuthnError || (e instanceof Error && e.name === 'NotAllowedError')) return MESSAGES.cancelled;
  console.warn(e);
  return 'Something went wrong. Please try again.';
}

const ask = async <T,>(path: string, body: object = {}) => askHelper<T>(path, body, await idToken());

export function Admin({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<Step>('loading');
  const [error, setError] = useState('');

  const begin = async () => {
    setError('');
    if (!isSignedIn()) return setStep('login');
    setStep('loading');
    try {
      const { phone } = await ask<{ phone: boolean }>('/admin/status');
      setStep(phone ? 'write' : 'setup');
    } catch (e) {
      setError(explain(e));
      const offline = (e instanceof LoginError && e.message === 'offline') || (e instanceof HelperError && e.code !== 'not-admin');
      if (!offline) signOut();
      setStep(offline ? 'trouble' : 'login');
    }
  };
  useEffect(() => void begin(), []);
  const leave = () => {
    signOut();
    setError('');
    setStep('login');
  };

  return (
    <Overlay label="Church admin" class="admin" onClose={onClose}>
      <header class="editions__bar">
        <button type="button" class="icon-button" aria-label="Back" onClick={onClose}>
          <Icon name="back" />
        </button>
        <h1 class="title-large">Church admin</h1>
        {(step === 'write' || step === 'setup') && (
          <button type="button" class="admin__out label-large" onClick={leave}>
            Log out
          </button>
        )}
      </header>
      <div class="admin__page">
        {step === 'loading' && <p class="body-medium">Please wait…</p>}
        {step === 'trouble' && (
          <>
            <Problem>{error}</Problem>
            <button type="button" class="button button--filled label-large" onClick={begin}>
              Try again
            </button>
          </>
        )}
        {step === 'login' && <Login error={error} onDone={begin} />}
        {step === 'setup' && <Setup onDone={() => setStep('write')} />}
        {step === 'write' && <Write onNewPhone={() => setStep('setup')} onSentList={() => setStep('sent')} />}
        {step === 'sent' && <SentList onBack={() => setStep('write')} />}
      </div>
    </Overlay>
  );
}

const Problem = ({ children }: { children: ComponentChildren }) => (
  <p class="admin__error body-medium" role="alert">
    {children}
  </p>
);

/** Runs one action at a time and shows what went wrong. */
function useWork(first = '') {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(first);
  const run = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (e) {
      setError(explain(e));
    }
    setBusy(false);
  };
  return { busy, error, setError, run };
}

function Login({ error: first, onDone }: { error: string; onDone: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [note, setNote] = useState('');
  const { busy, error, setError, run } = useWork(first);
  const forgot = () => {
    if (!email.includes('@')) return setError('Type your email first, then tap “Forgot password”.');
    run(async () => {
      await sendPasswordReset(email.trim());
      setNote('If this email is right, a link to set a new password is on its way. Check your spam folder too.');
    });
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          await signIn(email.trim(), password);
          onDone();
        });
      }}
    >
      <p class="body-medium">Only the church admin can log in here.</p>
      <label class="label-large">
        Email
        <input type="email" autocomplete="username" required value={email} onInput={(e) => setEmail(e.currentTarget.value)} />
      </label>
      <label class="label-large">
        Password
        <input type="password" autocomplete="current-password" required value={password} onInput={(e) => setPassword(e.currentTarget.value)} />
      </label>
      {error && <Problem>{error}</Problem>}
      {note && <p role="status">{note}</p>}
      <button type="submit" class="button button--filled label-large" disabled={busy}>
        {busy ? 'Please wait…' : 'Log in'}
      </button>
      <button type="button" class="button label-large" disabled={busy} onClick={forgot}>
        Forgot password
      </button>
    </form>
  );
}

function Setup({ onDone }: { onDone: () => void }) {
  const [code, setCode] = useState('');
  const [optionsJSON, setOptions] = useState<any>(null);
  const { busy, error, run } = useWork();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          // Two taps, because iPhones open Face ID only directly after a tap.
          if (!optionsJSON) return setOptions(await ask<any>('/admin/setup/start', { code }));
          try {
            const response = await startRegistration({ optionsJSON });
            await ask('/admin/setup/finish', { response });
          } catch (e) {
            setOptions(null);
            throw e;
          }
          onDone();
        });
      }}
    >
      <h2 class="title-medium">Set up this phone</h2>
      <p class="body-medium">
        You do this once. Afterwards, Face ID or your fingerprint is needed for every message. Only one phone can send, so this phone replaces an
        older one.
      </p>
      {optionsJSON ? (
        <p class="admin__done body-medium" role="status">
          The code is right. One more tap.
        </p>
      ) : (
        <label class="label-large">
          Setup code
          <input type="password" autocomplete="off" required value={code} onInput={(e) => setCode(e.currentTarget.value)} />
        </label>
      )}
      {error && <Problem>{error}</Problem>}
      <button type="submit" class="button button--filled label-large" disabled={busy}>
        {busy ? 'Please wait…' : optionsJSON ? 'Set up Face ID or fingerprint' : 'Continue'}
      </button>
    </form>
  );
}

const DRAFT = 'lggc.admin.draft';
const MAX_TITLE = 80;
const MAX_BODY = 700;
function savedDraft(): { title: string; body: string } {
  try {
    return { title: '', body: '', ...JSON.parse(localStorage.getItem(DRAFT) ?? '{}') };
  } catch {
    return { title: '', body: '' };
  }
}

function Write({ onNewPhone, onSentList }: { onNewPhone: () => void; onSentList: () => void }) {
  const [draft, setDraft] = useState(savedDraft);
  const [sending, setSending] = useState<{ everyone: boolean } | null>(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const title = draft.title.trim();
  const body = draft.body.trim();
  const ready = title !== '' && body !== '';

  const change = (part: Partial<typeof draft>) => {
    const next = { ...draft, ...part };
    setDraft(next);
    setNote('');
    setError('');
    localStorage.setItem(DRAFT, JSON.stringify(next));
  };

  if (sending) {
    const { everyone } = sending;
    return (
      <Confirm
        message={{ title, body }}
        phone={everyone ? undefined : phoneId()}
        onBack={() => setSending(null)}
        onSent={() => {
          setSending(null);
          if (everyone) {
            change({ title: '', body: '' });
            refreshMessages().catch(() => {}); // For the bell.
          }
          setNote(everyone ? 'Sent to everyone.' : 'Test sent to this phone.');
        }}
      />
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) setSending({ everyone: true });
      }}
    >
      {note && (
        <p class="admin__done body-medium" role="status">
          {note}
        </p>
      )}
      <label class="label-large">
        Title
        <input type="text" maxLength={MAX_TITLE} value={draft.title} onInput={(e) => change({ title: e.currentTarget.value })} />
      </label>
      <label class="label-large">
        Message
        <textarea rows={5} maxLength={MAX_BODY} value={draft.body} onInput={(e) => change({ body: e.currentTarget.value })} />
      </label>
      <p class="admin__count body-small">
        {draft.body.length} / {MAX_BODY}
      </p>
      {(title || body) && <Preview title={title} body={body} />}
      {error && <Problem>{error}</Problem>}
      <button
        type="button"
        class="button label-large"
        disabled={!ready}
        onClick={() => (phoneId() ? setSending({ everyone: false }) : setError(MESSAGES['phone-off']))}
      >
        Send a test to my phone
      </button>
      <button type="submit" class="button button--filled label-large" disabled={!ready}>
        Send to everyone
      </button>
      <button type="button" class="admin__link body-small" onClick={onSentList}>
        See or remove sent messages
      </button>
      <button type="button" class="admin__link body-small" onClick={onNewPhone}>
        Changed your phone? Set up this one
      </button>
    </form>
  );
}

/** What people see behind the bell. */
function SentList({ onBack }: { onBack: () => void }) {
  const { all: messages } = useMessages();
  const [asking, setAsking] = useState('');
  const [loaded, setLoaded] = useState(false);
  const { busy, error, run } = useWork();
  useEffect(() => void run(refreshMessages).then(() => setLoaded(true)), []);

  const remove = (id: string) =>
    run(async () => {
      setMessages((await ask<{ messages: ChurchMessage[] }>('/admin/messages/remove', { id })).messages);
      setAsking('');
    });
  return (
    <div class="admin__sure">
      <h2 class="title-medium">Sent messages</h2>
      <p class="body-medium">Removing a message takes it out of the app. It does not take back notifications already on people’s phones.</p>
      {error && <Problem>{error}</Problem>}
      {messages.map((m) => (
        <div key={m.id} class="admin__sent">
          <p class="body-small">{sentAt(m.at)}</p>
          <Preview title={m.title} body={m.body} />
          {asking === m.id ? (
            <button type="button" class="button button--filled label-large" disabled={busy} onClick={() => remove(m.id)}>
              {busy ? 'Please wait…' : 'Yes, remove it'}
            </button>
          ) : (
            <button type="button" class="button label-large" disabled={busy} onClick={() => setAsking(m.id)}>
              Remove
            </button>
          )}
        </div>
      ))}
      {messages.length === 0 && !error && <p class="body-medium">{loaded ? 'No messages yet.' : 'Please wait…'}</p>}
      <button type="button" class="button label-large" onClick={onBack}>
        Go back
      </button>
    </div>
  );
}

/**
 * iPhones open Face ID only directly after a tap, not after waiting for the internet.
 * So the message goes to the helper first, and the button only appears ready afterwards.
 */
function Confirm(props: { message: { title: string; body: string }; phone?: string; onBack: () => void; onSent: () => void }) {
  const { message, phone } = props;
  const [prepared, setPrepared] = useState<{ optionsJSON: any; at: number } | null>(null);
  const { busy, error, setError, run } = useWork();

  const prepare = async () => {
    setPrepared(null);
    const optionsJSON = await ask<any>('/admin/send/start', { ...message, phone });
    setPrepared({ optionsJSON, at: Date.now() });
  };
  useEffect(() => void run(prepare), []);

  const send = () => {
    if (!prepared) return run(prepare);
    // The helper forgets the message after 5 minutes.
    if (Date.now() - prepared.at > 270_000) {
      return run(async () => {
        await prepare();
        setError('That took a while. Please tap the button once more.');
      });
    }
    return run(async () => {
      const response = await startAuthentication({ optionsJSON: prepared.optionsJSON });
      setPrepared(null); // Each approval works once.
      try {
        await ask('/admin/send/finish', { response });
      } catch (e) {
        // The answer got lost, so nobody knows whether it was sent.
        throw e instanceof HelperError && (e.code === 'offline' || e.code === 'failed') ? new HelperError('unclear') : e;
      }
      props.onSent();
    });
  };

  const label = phone ? 'Yes, send the test' : 'Yes, send to everyone';
  return (
    <div class="admin__sure">
      <h2 class="title-medium">{phone ? 'Send this test to your phone?' : 'Send this to everyone?'}</h2>
      <Preview {...message} />
      {!phone && <p class="body-medium">It goes to every Android phone and iPhone with notifications on. You cannot take it back.</p>}
      {error && <Problem>{error}</Problem>}
      <button type="button" class="button button--filled label-large" disabled={busy} onClick={send}>
        {busy ? 'Please wait…' : prepared ? label : 'Try again'}
      </button>
      <button type="button" class="button label-large" disabled={busy} onClick={props.onBack}>
        Go back
      </button>
    </div>
  );
}

const Preview = ({ title, body }: { title: string; body: string }) => (
  <div class="admin__preview" aria-label="Preview">
    <img src="./church_logo.png" alt="" />
    <div>
      <p class="title-small">{title || 'Title'}</p>
      <p class="body-medium">{body || 'Message'}</p>
    </div>
  </div>
);
