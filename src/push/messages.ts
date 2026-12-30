import { useEffect, useState } from 'preact/hooks';
import { askHelper } from './helper';
import { pushOffered } from './push';

/** A message that was sent to everyone. */
export interface ChurchMessage {
  id: string;
  title: string;
  body: string;
  /** When it was sent, in milliseconds. */
  at: number;
}

const LIST = 'lggc.messages';
const SEEN = 'lggc.messages.seen';
const CHANGED = 'lggc-messages';

function read<T>(key: string, otherwise: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? otherwise;
  } catch {
    return otherwise;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage blocked or full: it is fetched again next time.
  }
}

let list = read<ChurchMessage[]>(LIST, []);
let seen = read<number>(SEEN, 0);
const changed = () => dispatchEvent(new Event(CHANGED));

export const hasUnread = (messages: ChurchMessage[], seenUntil: number) => messages.some((m) => m.at > seenUntil);

export function setMessages(messages: ChurchMessage[]) {
  list = messages;
  write(LIST, list);
  changed();
}

export async function refreshMessages() {
  setMessages((await askHelper<{ messages: ChurchMessage[] }>('/messages', {})).messages);
}

export function markSeen() {
  if (!hasUnread(list, seen)) return;
  seen = Math.max(...list.map((m) => m.at));
  write(SEEN, seen);
  changed();
}

export function useMessages() {
  const [, redraw] = useState({});
  useEffect(() => {
    const update = () => redraw({});
    addEventListener(CHANGED, update);
    return () => removeEventListener(CHANGED, update);
  }, []);
  return { messages: list, unread: hasUnread(list, seen) };
}

/** Looks for new messages when the app opens, comes back to the front, or a notification arrives. */
export function watchMessages(onTapped: () => void) {
  const look = () => {
    if (pushOffered() && !document.hidden) refreshMessages().catch(() => {}); // Offline: the saved list stays.
  };
  const fromWorker = (e: MessageEvent) => {
    if (e.data === 'message-arrived') look();
    if (e.data === 'message-tapped') onTapped();
  };
  look();
  document.addEventListener('visibilitychange', look);
  navigator.serviceWorker?.addEventListener('message', fromWorker);
  return () => {
    document.removeEventListener('visibilitychange', look);
    navigator.serviceWorker?.removeEventListener('message', fromWorker);
  };
}

export const sentAt = (at: number) =>
  new Date(at).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
