import { HELPER_URL } from './config';

/** `code` says what went wrong: one of the helper's own words, or "offline". */
export class HelperError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

export async function askHelper<T = unknown>(path: string, body: object, idToken?: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(HELPER_URL + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(idToken && { Authorization: `Bearer ${idToken}` }) },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new HelperError('offline');
  }
  const answer = await res.json().catch(() => ({}));
  if (!res.ok) throw new HelperError(answer.error ?? 'failed');
  return answer;
}
