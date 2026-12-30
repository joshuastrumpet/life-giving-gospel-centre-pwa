import { isApple, isInstalled } from '../pwa/install';
import { FIREBASE, FOR_EVERYONE, HELPER_URL, PUSH_KEY } from './config';
import { askHelper } from './helper';

/** install: an iPhone must add the app to its Home Screen first. */
export type PushState = 'on' | 'off' | 'blocked' | 'install' | 'unsupported';

const KEY = 'lggc.push';
const WEEK = 7 * 24 * 3600 * 1000;
interface Saved {
  phone: string;
  at: number;
  /** Joined after notifications opened for everyone; phones from testing join again. */
  everyone?: boolean;
}

function saved(): Saved | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
}

const TESTER = 'lggc.tester';
export const becomeTester = () => localStorage.setItem(TESTER, '1');
export function pushOffered() {
  if (!HELPER_URL) return false;
  try {
    return FOR_EVERYONE || localStorage.getItem(TESTER) !== null;
  } catch {
    return false; // Storage blocked: it could not be remembered anyway.
  }
}
/** This phone's address for messages, when notifications are on. */
export const phoneId = () => (pushState() === 'on' ? saved()?.phone : undefined);

export function pushState(): PushState {
  if (!('PushManager' in window) || !('Notification' in window) || !('serviceWorker' in navigator)) {
    return isApple() && !isInstalled() ? 'install' : 'unsupported';
  }
  if (Notification.permission === 'denied') return 'blocked';
  return Notification.permission === 'granted' && saved() ? 'on' : 'off';
}

const inTime = <T>(work: Promise<T>) =>
  Promise.race([work, new Promise<never>((_, fail) => setTimeout(() => fail(new Error('Too slow')), 30_000))]);

async function firebase() {
  const [{ getApps, initializeApp }, messaging] = await Promise.all([import('firebase/app'), import('firebase/messaging')]);
  return { ...messaging, instance: messaging.getMessaging(getApps()[0] ?? initializeApp(FIREBASE)) };
}

async function connect() {
  const { instance, onRegistered, register } = await firebase();
  const serviceWorkerRegistration = await inTime(navigator.serviceWorker.ready);
  let stop = () => {};
  const phone = await inTime(
    new Promise<string>((done, fail) => {
      stop = onRegistered(instance, done);
      register(instance, { vapidKey: PUSH_KEY, serviceWorkerRegistration }).catch(fail);
    }),
  ).finally(() => stop());
  await askHelper('/join', { phone });
  localStorage.setItem(KEY, JSON.stringify({ phone, at: Date.now(), everyone: FOR_EVERYONE } satisfies Saved));
}

/** Call it directly from a tap: iPhones only ask for permission then. */
export async function turnOn(): Promise<PushState> {
  if ((await Notification.requestPermission()) === 'granted') await connect();
  return pushState();
}

export async function turnOff(): Promise<PushState> {
  const phone = saved()?.phone;
  const { instance, unregister } = await firebase();
  // Unregistering alone already stops the messages, so leaving the group may fail.
  if (phone) await askHelper('/leave', { phone }).catch(() => {});
  await unregister(instance);
  localStorage.removeItem(KEY);
  return pushState();
}

/** A phone's address can change, so it is renewed once a week. */
export function keepConnected() {
  if (!pushOffered() || pushState() !== 'on') return;
  const { at, everyone } = saved()!;
  if (Date.now() - at > WEEK || (FOR_EVERYONE && !everyone)) connect().catch(console.warn);
}

const ASKED = 'lggc.push.asked';
/** The installed app asks once by itself. Afterwards it is in More. */
export function shouldAsk() {
  try {
    return isInstalled() && pushOffered() && pushState() === 'off' && localStorage.getItem(ASKED) === null;
  } catch {
    return false;
  }
}
export const wasAsked = () => localStorage.setItem(ASKED, '1');
