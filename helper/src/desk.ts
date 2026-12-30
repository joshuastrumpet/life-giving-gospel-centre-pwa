import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from '@simplewebauthn/server';
import { GoogleRefused, send, type Message, type Settings } from './google.ts';

/** What the helper remembers. In Cloudflare this is the storage of one Durable Object. */
export interface Store {
  get<T>(key: string): Promise<T | undefined>;
  put<T>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<boolean>;
}

/** An answer for the person using the app, unlike an unexpected error. */
export class Refused extends Error {
  constructor(
    readonly code: string,
    readonly status = 400,
  ) {
    super(code);
  }
}

interface Passkey {
  id: string;
  publicKey: Uint8Array<ArrayBuffer>;
  counter: number;
}
interface Waiting {
  challenge: string;
  until: number;
  message?: Message;
}

/** A message that went to everyone, shown behind the bell in the app. */
export interface Sent {
  id: string;
  title: string;
  body: string;
  at: number;
}

export const MAX_TITLE = 80;
export const MAX_BODY = 700;
export const PHONE_ID = /^[\w-]{22}$/;
const KEEP = 50;
const FIVE_MINUTES = 300_000;
const WRONG_CODES = 5;
const LOCKED_FOR = 3_600_000;

const same = async (a: string, b: string) => {
  const [x, y] = await Promise.all([a, b].map((s) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))));
  const other = new Uint8Array(y);
  return new Uint8Array(x).reduce((difference, byte, i) => difference | (byte ^ other[i]), 0) === 0;
};

/** A challenge works once: it is removed before it is checked. */
async function take(store: Store, key: string): Promise<Waiting> {
  const waiting = await store.get<Waiting>(key);
  await store.delete(key);
  if (!waiting || waiting.until < Date.now()) throw new Refused('expired');
  return waiting;
}

export async function setupStart(env: Settings, store: Store, code: unknown) {
  const wrong = (await store.get<{ count: number; until: number }>('wrong')) ?? { count: 0, until: 0 };
  const recent = wrong.until > Date.now() ? wrong.count : 0;
  if (recent >= WRONG_CODES) throw new Refused('locked', 429);
  // Counted before the check, so that many guesses at once don't slip through.
  await store.put('wrong', { count: recent + 1, until: Date.now() + LOCKED_FOR });
  if (!env.SETUP_CODE || typeof code !== 'string' || !(await same(code.trim(), env.SETUP_CODE.trim()))) throw new Refused('wrong-code', 403);
  await store.delete('wrong');

  const options = await generateRegistrationOptions({
    rpName: 'Life Giving Gospel Centre',
    rpID: new URL(env.APP_ORIGIN).hostname,
    userName: 'Church admin',
    userID: new TextEncoder().encode(env.ADMIN_UID),
    authenticatorSelection: { residentKey: 'preferred', userVerification: 'required', authenticatorAttachment: 'platform' },
  });
  await store.put<Waiting>('setup', { challenge: options.challenge, until: Date.now() + FIVE_MINUTES });
  return options;
}

/** The new phone replaces the old one, so a lost phone stops working. */
export async function setupFinish(env: Settings, store: Store, response: RegistrationResponseJSON) {
  const { challenge } = await take(store, 'setup');
  const result = await verifyRegistrationResponse({
    response,
    expectedChallenge: challenge,
    expectedOrigin: env.APP_ORIGIN,
    expectedRPID: new URL(env.APP_ORIGIN).hostname,
    requireUserVerification: true,
  }).catch(() => undefined);
  if (!result?.verified) throw new Refused('not-verified', 403);
  const { id, publicKey, counter } = result.registrationInfo.credential;
  await store.delete('send');
  await store.put<Passkey>('passkey', { id, publicKey, counter });
}

// Per group, so that messages from testing disappear when TOPIC changes.
const listKey = (env: Settings) => `sent:${env.TOPIC}`;

export const sentMessages = async (env: Settings, store: Store) => ({ messages: (await store.get<Sent[]>(listKey(env))) ?? [] });

export async function removeMessage(env: Settings, store: Store, id: unknown) {
  const messages = (await sentMessages(env, store)).messages.filter((m) => m.id !== id);
  await store.put(listKey(env), messages);
  return { messages };
}

function readMessage(input: { title?: unknown; body?: unknown; phone?: unknown }): Message {
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const body = typeof input.body === 'string' ? input.body.trim() : '';
  if (!title || !body || title.length > MAX_TITLE || body.length > MAX_BODY) throw new Refused('bad-message');
  if (input.phone === undefined) return { title, body };
  if (typeof input.phone !== 'string' || !PHONE_ID.test(input.phone)) throw new Refused('bad-message');
  return { title, body, phone: input.phone };
}

/** Keeps the message here, so that what was approved with the fingerprint is exactly what is sent. */
export async function sendStart(env: Settings, store: Store, input: object) {
  const message = readMessage(input);
  const passkey = await store.get<Passkey>('passkey');
  if (!passkey) throw new Refused('no-phone', 409);
  const options = await generateAuthenticationOptions({
    rpID: new URL(env.APP_ORIGIN).hostname,
    allowCredentials: [{ id: passkey.id }],
    userVerification: 'required',
  });
  await store.put<Waiting>('send', { challenge: options.challenge, until: Date.now() + FIVE_MINUTES, message });
  return options;
}

export async function sendFinish(env: Settings, store: Store, response: AuthenticationResponseJSON) {
  const { challenge, message } = await take(store, 'send');
  const passkey = await store.get<Passkey>('passkey');
  if (!passkey || !message) throw new Refused('no-phone', 409);
  const result = await verifyAuthenticationResponse({
    response,
    expectedChallenge: challenge,
    expectedOrigin: env.APP_ORIGIN,
    expectedRPID: new URL(env.APP_ORIGIN).hostname,
    credential: passkey,
    requireUserVerification: true,
  }).catch(() => undefined);
  if (!result?.verified || response.id !== passkey.id) throw new Refused('not-verified', 403);
  await store.put<Passkey>('passkey', { ...passkey, counter: result.authenticationInfo.newCounter });
  try {
    await send(env, message);
  } catch (e) {
    if (!(e instanceof GoogleRefused)) throw e; // It may have been sent all the same.
    console.error(e);
    throw new Refused('not-sent', 502);
  }
  if (message.phone) return; // A test.
  const { messages } = await sentMessages(env, store);
  const sent: Sent = { id: crypto.randomUUID(), title: message.title, body: message.body, at: Date.now() };
  await store.put(listKey(env), [sent, ...messages].slice(0, KEEP));
}
