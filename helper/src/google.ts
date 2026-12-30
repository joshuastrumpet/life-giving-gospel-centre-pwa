/** Everything that talks to Google. */
export interface Settings {
  APP_ORIGIN: string;
  PROJECT: string;
  WEB_KEY: string;
  TOPIC: string;
  FCM_URL: string;
  LOGIN_URL: string;
  /** Service account file. Secret: it can send messages. */
  GOOGLE_KEY: string;
  /** The one Firebase user who may send. */
  ADMIN_UID: string;
  /** Needed to set up a phone for sending. Kept by the owner. */
  SETUP_CODE: string;
}

export interface Message {
  title: string;
  body: string;
  /** One phone, for a test. Without it the message goes to everyone. */
  phone?: string;
}

const base64url = (data: string | ArrayBuffer) => {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

let saved: { token: string; until: number } | undefined;

async function accessToken(env: Settings): Promise<string> {
  if (saved && saved.until > Date.now()) return saved.token;
  const account = JSON.parse(env.GOOGLE_KEY) as { client_email: string; private_key: string; token_uri: string };
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    iss: account.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/cloud-platform',
    aud: account.token_uri,
    iat: now,
    exp: now + 3600,
  };
  const unsigned = `${base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${base64url(JSON.stringify(claims))}`;
  const der = Uint8Array.from(atob(account.private_key.replace(/-----[^-]+-----|\s/g, '')), (c) => c.charCodeAt(0));
  const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
  const key = await crypto.subtle.importKey('pkcs8', der, algorithm, false, ['sign']);
  const signature = await crypto.subtle.sign(algorithm, key, new TextEncoder().encode(unsigned));
  const res = await fetch(account.token_uri, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${base64url(signature)}`,
    }),
  });
  await check(res, 'Google sign-in');
  const { access_token, expires_in } = (await res.json()) as { access_token: string; expires_in: number };
  saved = { token: access_token, until: Date.now() + (expires_in - 300) * 1000 };
  return access_token;
}

async function fcm(env: Settings, method: string, path: string, body: unknown = {}) {
  return fetch(`${env.FCM_URL}/v1/projects/${env.PROJECT}/${path}`, {
    method,
    headers: { Authorization: `Bearer ${await accessToken(env)}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

/** Google answered, and said no. */
export class GoogleRefused extends Error {}

async function check(res: Response, what: string, alsoFine?: number) {
  if (res.ok || res.status === alsoFine) return;
  const text = `${what} ${res.status}: ${(await res.text()).slice(0, 300)}`;
  throw res.status < 500 ? new GoogleRefused(text) : new Error(text);
}

export async function join(env: Settings, phone: string) {
  // 409: it is in the group already.
  await check(await fcm(env, 'POST', `registrations/${phone}/topicSubscriptions?topicName=${env.TOPIC}`), 'join', 409);
}

export async function leave(env: Settings, phone: string) {
  await check(await fcm(env, 'DELETE', `registrations/${phone}/topicSubscriptions/${env.TOPIC}`), 'leave', 404);
}

export async function send(env: Settings, { title, body, phone }: Message) {
  const message = {
    ...(phone ? { fid: phone } : { topic: env.TOPIC }),
    notification: { title, body },
    android: {
      priority: 'HIGH',
      ttl: '259200s',
      notification: { channel_id: 'church_announcements_channel', icon: 'ic_church_logo' },
    },
    webpush: { headers: { Urgency: 'high', TTL: '259200' } },
  };
  await check(await fcm(env, 'POST', 'messages:send', { message }), 'send');
}

/** Google checks the login, and also refuses it when the account was disabled or the password changed. */
export async function isAdmin(env: Settings, idToken: string): Promise<boolean> {
  if (!idToken || !env.ADMIN_UID) return false;
  const res = await fetch(`${env.LOGIN_URL}/v1/accounts:lookup?key=${env.WEB_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  if (res.status >= 500) throw new Error(`login check ${res.status}`);
  if (!res.ok) return false;
  const { users } = (await res.json()) as { users?: { localId: string; disabled?: boolean }[] };
  return users?.length === 1 && users[0].localId === env.ADMIN_UID && !users[0].disabled;
}
