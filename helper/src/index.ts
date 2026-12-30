import { DurableObject } from 'cloudflare:workers';
import { PHONE_ID, Refused, removeMessage, sendFinish, sendStart, sentMessages, setupFinish, setupStart } from './desk.ts';
import { isAdmin, join, leave, type Settings } from './google.ts';

interface Env extends Settings {
  DESK: DurableObjectNamespace<Desk>;
  LIMIT: RateLimit;
}

type Answer = { status: number; body: unknown };

const answer = async (work: () => Promise<unknown>): Promise<Answer> => {
  try {
    return { status: 200, body: (await work()) ?? {} };
  } catch (e) {
    if (e instanceof Refused) return { status: e.status, body: { error: e.code } };
    console.error(e);
    return { status: 502, body: { error: 'failed' } };
  }
};

/** One single object for the admin, so two requests can never use the same approval. */
export class Desk extends DurableObject<Env> {
  async handle(path: string, input: any): Promise<string> {
    const store = this.ctx.storage;
    const result = await answer(async () => {
      switch (path) {
        case '/messages':
          return sentMessages(this.env, store);
        case '/admin/messages/remove':
          return removeMessage(this.env, store, input.id);
        case '/admin/status':
          return { phone: !!(await store.get('passkey')) };
        case '/admin/setup/start':
          return setupStart(this.env, store, input.code);
        case '/admin/setup/finish':
          return setupFinish(this.env, store, input.response);
        case '/admin/send/start':
          return sendStart(this.env, store, input);
        case '/admin/send/finish':
          return sendFinish(this.env, store, input.response);
        default:
          throw new Refused('not-found', 404);
      }
    });
    return JSON.stringify(result);
  }
}

async function route(request: Request, env: Env): Promise<Answer> {
  const path = new URL(request.url).pathname;
  if (request.method !== 'POST') return { status: 405, body: { error: 'not-found' } };
  if (request.headers.get('Origin') !== env.APP_ORIGIN) return { status: 403, body: { error: 'origin' } };
  const { success } = await env.LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') ?? '' });
  if (!success) return { status: 429, body: { error: 'locked' } };

  const text = await request.text();
  let input: any;
  try {
    input = JSON.parse(text.slice(0, 20_000));
  } catch {}
  if (!input || typeof input !== 'object') return { status: 400, body: { error: 'bad-request' } };

  return answer(async () => {
    if (path === '/join' || path === '/leave') {
      if (typeof input.phone !== 'string' || !PHONE_ID.test(input.phone)) throw new Refused('bad-request');
      return path === '/join' ? join(env, input.phone) : leave(env, input.phone);
    }
    // The list is for everyone; all other work at the desk is for the admin.
    if (path !== '/messages') {
      if (!path.startsWith('/admin/')) throw new Refused('not-found', 404);
      const idToken = request.headers.get('Authorization')?.replace(/^Bearer /, '') ?? '';
      if (!(await isAdmin(env, idToken))) throw new Refused('not-admin', 401);
    }
    const result = JSON.parse(await env.DESK.getByName('admin').handle(path, input)) as Answer;
    if (result.status !== 200) throw new Refused((result.body as { error: string }).error, result.status);
    return result.body;
  });
}

export default {
  async fetch(request, env) {
    const headers = {
      'Access-Control-Allow-Origin': env.APP_ORIGIN,
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Max-Age': '86400',
      'Cache-Control': 'no-store',
      Vary: 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    const { status, body } = await route(request, env);
    return Response.json(body, { status, headers });
  },
} satisfies ExportedHandler<Env>;
