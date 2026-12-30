import { FIREBASE } from '../../push/config';

const KEY = 'lggc.admin';
const LOGIN: string = import.meta.env.VITE_LOGIN_URL ?? 'https://identitytoolkit.googleapis.com';
const REFRESH: string = import.meta.env.VITE_REFRESH_URL ?? 'https://securetoken.googleapis.com';

let current: { idToken: string; until: number } | null = null;

export class LoginError extends Error {}

async function google(url: string, body: object) {
  let res: Response;
  try {
    res = await fetch(`${url}?key=${FIREBASE.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new LoginError('offline');
  }
  const answer = await res.json().catch(() => ({}));
  if (!res.ok) throw new LoginError(res.status >= 500 ? 'offline' : (answer.error?.message ?? 'failed'));
  return answer;
}

const keep = (idToken: string, seconds: string, refreshToken: string) => {
  current = { idToken, until: Date.now() + (Number(seconds) - 120) * 1000 };
  localStorage.setItem(KEY, refreshToken);
};

export const isSignedIn = () => localStorage.getItem(KEY) !== null;

export async function signIn(email: string, password: string) {
  const a = await google(`${LOGIN}/v1/accounts:signInWithPassword`, { email, password, returnSecureToken: true });
  keep(a.idToken, a.expiresIn, a.refreshToken);
}

export function signOut() {
  current = null;
  localStorage.removeItem(KEY);
}

export async function idToken(): Promise<string> {
  if (current && current.until > Date.now()) return current.idToken;
  const a = await google(`${REFRESH}/v1/token`, { grant_type: 'refresh_token', refresh_token: localStorage.getItem(KEY) });
  keep(a.id_token, a.expires_in, a.refresh_token);
  return a.id_token;
}

export const sendPasswordReset = (email: string) => google(`${LOGIN}/v1/accounts:sendOobCode`, { requestType: 'PASSWORD_RESET', email });
