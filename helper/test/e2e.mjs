// Tests the app and the helper together, with a pretend Google. Sends nothing to real phones.
// Run from helper/: npm test [folder for screenshots]
import { spawn, execSync } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '../../node_modules/playwright-core/index.mjs';

const APP = 'http://localhost:4199', HELPER = 'http://localhost:8799', GOOGLE = 'http://localhost:8798';
const shots = process.argv[2];
const root = join(import.meta.dirname, '../..');
const tmp = mkdtempSync(join(tmpdir(), 'lggc-e2e-'));
let failures = 0;
const check = (name, ok, more = '') => { if (!ok) failures++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : more); };

// --- pretend Google
const google = { sent: [], joined: new Set(), refuse: 0, disabled: false, password: 'right horse battery', drop: false };
const users = { 'pastor-token': 'PASTOR', 'other-token': 'SOMEONE' };
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Content-Type': 'application/json' };
const server = createServer(async (req, res) => {
  let text = ''; for await (const c of req) text += c;
  const say = (status, body) => { res.writeHead(status, cors); res.end(JSON.stringify(body)); };
  if (req.method === 'OPTIONS') return say(200, {});
  const path = req.url.split('?')[0];
  const body = text.startsWith('{') ? JSON.parse(text) : {};
  if (path === '/token') return say(200, { access_token: 'google-access', expires_in: 3600 });
  if (path === '/v1/token') return google.disabled ? say(400, { error: { message: 'USER_DISABLED' } }) : say(200, { id_token: 'pastor-token', refresh_token: 'r', expires_in: '3600' });
  if (path.endsWith('signInWithPassword')) return body.password === google.password ? say(200, { idToken: body.email.startsWith('pastor') ? 'pastor-token' : 'other-token', refreshToken: 'r', expiresIn: '3600' }) : say(400, { error: { message: 'INVALID_LOGIN_CREDENTIALS' } });
  if (path.endsWith('accounts:lookup')) return users[body.idToken] && !google.disabled ? say(200, { users: [{ localId: users[body.idToken] }] }) : say(400, { error: { message: 'INVALID_ID_TOKEN' } });
  if (req.headers.authorization !== 'Bearer google-access') return say(401, {});
  const topic = path.match(/registrations\/([\w-]+)\/topicSubscriptions/);
  if (topic) { req.method === 'POST' ? google.joined.add(topic[1]) : google.joined.delete(topic[1]); return say(200, {}); }
  if (path.endsWith('messages:send')) { if (google.refuse) return say(google.refuse, {}); google.sent.push(body.message); return say(200, { name: 'x' }); }
  say(404, {});
}).listen(8798);

// --- the helper and the app
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
const key = JSON.stringify({ client_email: 'test@test', private_key: privateKey, token_uri: `${GOOGLE}/token` });
writeFileSync(join(tmp, 'vars'), `APP_ORIGIN="${APP}"\nFCM_URL="${GOOGLE}"\nLOGIN_URL="${GOOGLE}"\nADMIN_UID="PASTOR"\nSETUP_CODE="blue river 4821"\nGOOGLE_KEY='${key}'\n`);
const quiet = { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' };
const run = (file, args, cwd, env = quiet) => { const p = spawn(process.execPath, [file, ...args], { cwd, env }); p.log = ''; p.stdout.on('data', (d) => (p.log += d)); p.stderr.on('data', (d) => (p.log += d)); return p; };
const build = run('node_modules/vite/bin/vite.js', ['build', '--outDir', join(tmp, 'app'), '--emptyOutDir'], root, { ...quiet, VITE_HELPER_URL: HELPER, VITE_LOGIN_URL: GOOGLE, VITE_REFRESH_URL: GOOGLE });
const helper = run('node_modules/wrangler/bin/wrangler.js', ['dev', '--port', '8799', '--env-file', join(tmp, 'vars'), '--persist-to', join(tmp, 'state')], join(root, 'helper'));
await new Promise((ok, no) => build.on('exit', (c) => (c ? no(new Error(build.log)) : ok())));
const web = run('node_modules/vite/bin/vite.js', ['preview', '--port', '4199', '--strictPort', '--outDir', join(tmp, 'app')], root);
const up = async (url) => { for (let i = 0; i < 100; i++) { if (await fetch(url).catch(() => null)) return; await new Promise((r) => setTimeout(r, 200)); } throw new Error(`${url} did not start\n${helper.log}${web.log}`); };

let browser;
try {
  await Promise.all([up(APP), up(HELPER)]);
  const call = async (path, body = {}, token, origin = APP) => {
    const r = await fetch(HELPER + path, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: JSON.stringify(body) });
    return { status: r.status, ...(await r.json()) };
  };
  const hello = { title: 'Hello', body: 'World' };

  // --- break-in attempts before anything is set up
  check('no login is refused', (await call('/admin/send/start', hello)).status === 401);
  check('made-up login is refused', (await call('/admin/send/start', hello, 'fake')).status === 401);
  check('another account is refused', (await call('/admin/send/start', hello, 'other-token')).status === 401);
  check('another website is refused', (await call('/admin/status', {}, 'pastor-token', 'https://evil.example')).status === 403);
  check('the right login alone cannot send', (await call('/admin/send/start', hello, 'pastor-token')).error === 'no-phone');
  check('bad phone address is refused', (await call('/join', { phone: '../x' })).status === 400);
  check('a stranger cannot remove messages', (await call('/admin/messages/remove', { id: 'x' })).status === 401);
  check('the list starts empty', (await call('/messages')).messages?.length === 0);
  check('damaged request is refused', (await call('/join', null)).status === 400);

  // --- the app
  browser = await chromium.launch({ channel: 'chrome' });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await ctx.grantPermissions(['notifications'], { origin: APP });
  await ctx.addInitScript(() => {
    const bytes = new Uint8Array(65).fill(7).buffer;
    const sub = { endpoint: 'https://push.example/1', getKey: () => bytes, toJSON: () => ({}), unsubscribe: async () => ((window.__sub = null), true), options: { applicationServerKey: null } };
    PushManager.prototype.subscribe = async () => (window.__sub = sub);
    PushManager.prototype.getSubscription = async () => window.__sub ?? null;
  });
  await ctx.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => !window.name.includes('browser') })); // Installed.
  // As strict as an iPhone: Face ID only directly inside a tap, not after waiting for the internet.
  await ctx.addInitScript(() => {
    let inTap = false;
    addEventListener('click', () => (inTap = true), true);
    addEventListener('click', () => (inTap = false));
    addEventListener('submit', () => (inTap = true), true);
    addEventListener('submit', () => (inTap = false));
    for (const name of ['get', 'create']) {
      const real = navigator.credentials[name].bind(navigator.credentials);
      navigator.credentials[name] = (o) => (inTap ? real(o) : Promise.reject(new DOMException('Not in a tap', 'NotAllowedError')));
    }
  });
  const json = (body) => ({ status: 200, headers: cors, body: JSON.stringify(body) });
  const asked = [];
  let fid;
  await ctx.route(/https:\/\/(firebaseinstallations|fcmregistrations)\.googleapis\.com/, (r) => {
    const path = new URL(r.request().url()).pathname;
    asked.push(`${r.request().method()} ${path}`);
    const token = { token: 'x.e30.y', expiresIn: '604800s' };
    if (path.endsWith('authTokens:generate')) return r.fulfill(json(token));
    if (path.endsWith('/installations')) {
      fid = r.request().postDataJSON().fid;
      return r.fulfill(json({ name: 'n', fid, refreshToken: 'r', authToken: token }));
    }
    return r.fulfill(json({ name: `projects/x/registrations/${fid}` }));
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const warnings = [];
  page.on('console', (m) => ['warning', 'error'].includes(m.type()) && warnings.push(m.text()));
  const shot = (name) => shots && page.screenshot({ path: join(shots, `n-${name}.png`) });
  const see = (text) => page.getByText(text).first().waitFor({ timeout: 8000 }).then(() => true, () => false);
  const tap = (name) => page.getByRole('button', { name, exact: true }).click();

  await page.goto(APP);
  await page.evaluate(() => navigator.serviceWorker.ready);
  const ask = page.getByRole('dialog', { name: 'Notifications' });
  const asks = () => ask.waitFor({ timeout: 4000 }).then(() => true, () => false);
  await page.evaluate(() => (window.name = 'browser'));
  await page.reload();
  check('a visitor in the browser is not asked', !(await asks()) && (await page.locator('dialog').count()) === 0);
  await page.evaluate(() => (window.name = ''));
  await page.reload();
  const tour = page.getByRole('dialog', { name: 'Tour of the app' });
  const tours = () => tour.waitFor({ timeout: 4000 }).then(() => true, () => false);
  check('the installed app starts with the tour', await tours());
  await shot('tour-0');
  await tap('Start');
  const titles = [];
  for (let i = 1; i < 7; i++) {
    titles.push(await tour.locator('h2').innerText());
    const card = await tour.locator('.tour__card').boundingBox(), ring = await tour.locator('.tour__ring').boundingBox();
    check(`step ${i} fits and leaves its button free`, card.y >= 0 && card.y + card.height <= 844 && (card.y + card.height <= ring.y || card.y >= ring.y + ring.height), JSON.stringify({ card, ring }));
    await shot(`tour-${i}`);
    await tap(i < 6 ? 'Next' : 'Done');
  }
  check('the tour shows every part', titles.join() === 'Home,Resources,Media,Apps,More,Church messages', titles.join());
  check('then the app asks about notifications', await asks());
  await page.waitForTimeout(400);
  await shot('ask');
  await tap('Not now');
  await page.reload();
  check('it does not ask again', !(await asks()) && (await page.locator('dialog').count()) === 0);
  await page.goto(`${APP}/#/more`); await page.reload();
  await page.locator('.more__row', { hasText: 'Tour of the app' }).click();
  check('the tour is in More', await tours());
  await tap('Start');
  await page.goBack();
  check('Back closes the tour', await tour.waitFor({ state: 'detached', timeout: 3000 }).then(() => true, () => false) && page.url().endsWith('#/more'), page.url());
  await page.locator('.more__row', { hasText: 'Tour of the app' }).click();
  await tap('Skip');
  await tour.waitFor({ state: 'detached' });
  await page.goto(APP);
  await page.evaluate(() => localStorage.removeItem('lggc.push.asked'));
  await page.reload();
  await asks();
  await tap('Turn on notifications');
  check('turning on from the question works', (await see('Notifications are on.')) && google.joined.size === 1, [...asked, ...warnings].join('\n'));
  await tap('Close');
  await page.waitForTimeout(400);
  google.joined.clear();
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('lggc.push')); delete s.everyone; localStorage.setItem('lggc.push', JSON.stringify(s)); });
  await page.reload();
  for (let i = 0; i < 40 && !google.joined.size; i++) await page.waitForTimeout(200);
  check('a phone from testing moves to the new group by itself', google.joined.size === 1, warnings.join('\n'));
  await page.goto(`${APP}/#/more`); await page.reload();
  const row = page.locator('.more__row', { hasText: 'Notifications' });
  check('everyone sees Notifications', await row.isVisible());
  const bell = page.locator('.top-bar__bell'), dot = page.locator('.top-bar__dot');
  check('and the bell', await bell.isVisible());
  await page.getByRole('button', { name: /^About our church/ }).click();
  for (let i = 0; i < 5; i++) await page.getByText(/^Version \d/).click();
  await see('Only the church admin can log in here.');
  await tap('Back');
  await row.click();
  await tap('Turn off notifications');
  await see('Get church news');
  await shot('dialog');
  await tap('Turn on notifications');
  check('notifications turn on', await see('Notifications are on.'), [...asked, ...warnings].join('\n'));
  check('the phone joined the group', google.joined.size === 1, [...google.joined].join());
  const phone = [...google.joined][0];
  await shot('on');
  await tap('Close');
  await page.waitForTimeout(400);
  check('the row says On', await page.locator('.more__row', { hasText: /Notifications\s*On/ }).isVisible());

  // --- a message arrives
  const cdp = await ctx.newCDPSession(page);
  let registrationId;
  cdp.on('ServiceWorker.workerRegistrationUpdated', (e) => (registrationId = e.registrations[0]?.registrationId ?? registrationId));
  await cdp.send('ServiceWorker.enable');
  await page.waitForTimeout(500);
  const shown = () => page.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map((n) => [n.title, n.body]));
  await cdp.send('ServiceWorker.deliverPushMessage', { origin: APP, registrationId, data: JSON.stringify({ notification: { title: 'ஆராதனை', body: 'நாளை காலை 9:30' } }) });
  await page.waitForTimeout(1000);
  check('a message is shown, in Tamil', JSON.stringify(await shown()).includes('நாளை காலை 9:30'), JSON.stringify(await shown()));
  await cdp.send('ServiceWorker.deliverPushMessage', { origin: APP, registrationId, data: 'broken' });
  await page.waitForTimeout(700);
  check('a damaged message still shows something', (await shown()).length >= 1 && JSON.stringify(await shown()).includes('Life Giving Gospel Centre'));

  // --- admin
  await page.getByRole('button', { name: /^About our church/ }).click();
  const version = page.getByText(/^Version \d/);
  await version.scrollIntoViewIfNeeded();
  await shot('version');
  for (let i = 0; i < 4; i++) await version.click();
  await page.waitForTimeout(500);
  check('4 taps do nothing', await version.isVisible());
  await version.click();
  check('5 taps open the login', await see('Only the church admin can log in here.'));
  await shot('login');
  const login = async (email, password) => { await page.getByLabel('Email').fill(email); await page.getByLabel('Password').fill(password); await tap('Log in'); };
  await login('pastor@example.com', 'guess');
  check('wrong password is explained', await see('The email or password is not right.'));
  await login('other@example.com', google.password);
  check('another account cannot enter', await see('This account cannot send messages.'));
  await login('pastor@example.com', google.password);
  check('the admin gets in', await see('Set up this phone'));
  await shot('setup');

  await cdp.send('WebAuthn.enable');
  const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
  const setUp = async (code) => { await page.getByLabel('Setup code').fill(code); await tap('Continue'); };
  await setUp('12345');
  check('wrong setup code is refused', await see('That setup code is not right.'));
  await setUp('blue river 4821');
  await tap('Set up Face ID or fingerprint');
  check('fingerprint is set up', await page.getByLabel('Title').waitFor({ timeout: 8000 }).then(() => true, () => false), await page.innerText('.admin'));

  const TITLE = 'ஞாயிறு ஆராதனை', BODY = 'நாளை காலை 9:30 மணிக்கு ஆராதனை நடைபெறும்.\nAll are welcome!';
  await page.getByLabel('Title').fill(TITLE);
  await page.getByLabel('Message').fill(BODY);
  await shot('write');
  for (let i = 0; i < 3; i++) {
    await tap('Send a test to my phone');
    await tap('Yes, send the test');
    await see('Test sent to this phone.');
  }
  check('several tests in a row work', google.sent.length === 3, `${google.sent.length} sent: ${await page.innerText('.admin')}`);
  google.sent.splice(1);
  check('test goes out', await see('Test sent to this phone.'));
  check('the test goes to this phone only', google.sent.length === 1 && google.sent[0].fid === phone && !google.sent[0].topic, JSON.stringify(google.sent));

  await tap('Send to everyone');
  check('it asks first', (await see('Send this to everyone?')) && google.sent.length === 1);
  await shot('sure');
  await cdp.send('WebAuthn.setUserVerified', { authenticatorId, isUserVerified: false });
  await tap('Yes, send to everyone');
  await page.locator('.admin__error').waitFor({ timeout: 70000 }).catch(() => {});
  check('a wrong finger sends nothing', google.sent.length === 1 && (await page.locator('.admin__error').isVisible()));
  await cdp.send('WebAuthn.setUserVerified', { authenticatorId, isUserVerified: true });
  google.refuse = 400;
  if (await page.getByRole('button', { name: 'Try again' }).isVisible()) await tap('Try again');
  await tap('Yes, send to everyone');
  check('a refusal by Google is explained', await see('Nothing was sent. Please try again.'), await page.innerText('.admin'));
  google.refuse = 503;
  await tap('Try again');
  await tap('Yes, send to everyone');
  check('an unclear result says so', await see('The message may have gone out'), await page.innerText('.admin'));
  google.refuse = 0;
  await tap('Try again');

  // Copy the approval that the phone sends, to try it again.
  let approval;
  page.on('request', (r) => r.url().endsWith('/admin/send/finish') && (approval = r.postDataJSON()));
  await tap('Yes, send to everyone');
  check('it is sent to everyone', await see('Sent to everyone.'));
  const last = google.sent.at(-1);
  check('text arrives unchanged, to the group for everyone', google.sent.length === 2 && last.topic === 'church_all' && last.notification.title === TITLE && last.notification.body === BODY, JSON.stringify(last));
  check('Android details are right', last.android.notification.channel_id === 'church_announcements_channel');
  check('the form is empty again', (await page.getByLabel('Title').inputValue()) === '');
  await shot('sent');

  // --- the bell
  const listed = (await call('/messages')).messages;
  check('the bell list has it, without the tests', listed.length === 1 && listed[0].title === TITLE && listed[0].body === BODY, JSON.stringify(listed));
  await page.goto(`${APP}/#/home`); await page.reload();
  check('the red dot shows', await dot.waitFor({ timeout: 8000 }).then(() => true, () => false));
  await page.waitForTimeout(500);
  await shot('bell');
  check('a notification is waiting on the phone', (await shown()).length > 0);
  await bell.click();
  check('the bell opens the message in full', (await see('All are welcome!')) && (await page.locator('.messages__body').innerText()) === BODY);
  await page.waitForTimeout(400);
  await shot('messages');
  check('opening the bell tidies the phone\'s notifications', (await shown()).length === 0, JSON.stringify(await shown()));
  await tap('Back');
  check('the red dot is gone', await dot.waitFor({ state: 'detached', timeout: 3000 }).then(() => true, () => false));
  const worker = ctx.serviceWorkers()[0];
  await worker.evaluate(async () => { for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage('message-tapped'); });
  check('tapping a notification opens the list', await page.locator('.messages__card').waitFor({ timeout: 5000 }).then(() => true, () => false));
  await ctx.setOffline(true); await page.reload();
  check('the list works offline', (await see('All are welcome!')) && (await see('Could not get new messages.')), await page.innerText('body'));
  await ctx.setOffline(false);
  await page.reload();
  await see('All are welcome!');
  await tap('Clear all');
  await page.waitForTimeout(400);
  await shot('clear');
  await tap('Cancel');
  check('Cancel keeps the messages', await page.locator('.messages__card').isVisible());
  await page.waitForTimeout(400);
  await tap('Clear all');
  await tap('Clear');
  check('Clear all empties the list', (await see('No new messages.')) && (await page.locator('.messages__card').count()) === 0);
  await page.waitForTimeout(400);
  await shot('cleared');
  await page.reload();
  check('it stays empty, with no red dot', (await see('No new messages.')) && (await dot.count()) === 0);
  check('others still have the message', (await call('/messages')).messages.length === 1);
  await page.goto(`${APP}/#/more/admin/messages`); await page.reload();
  await tap('See or remove sent messages');
  await tap('Remove');
  await shot('remove');
  await tap('Yes, remove it');
  check('the admin can remove a message', (await see('No messages yet.')) && (await call('/messages')).messages.length === 0);
  await tap('Go back');

  // --- break-in attempts afterwards
  check('a copied approval does not send again', (await call('/admin/send/finish', approval, 'pastor-token')).error === 'expired');
  await call('/admin/send/start', { title: 'FAKE', body: 'FAKE' }, 'pastor-token');
  check('an old approval does not fit a new message', (await call('/admin/send/finish', approval, 'pastor-token')).status === 403);
  check('too long a message is refused', (await call('/admin/send/start', { title: 'x', body: 'y'.repeat(701) }, 'pastor-token')).status === 400);
  const guesses = await Promise.all(Array.from({ length: 12 }, () => call('/admin/setup/start', { code: 'guess' }, 'pastor-token')));
  check('guessing the setup code gets locked', guesses.filter((g) => g.status === 403).length <= 5 && guesses.some((g) => g.error === 'locked'), JSON.stringify(guesses.map((g) => g.error)));
  check('locked even with the right code', (await call('/admin/setup/start', { code: 'blue river 4821' }, 'pastor-token')).error === 'locked');
  check('nothing else was sent', google.sent.length === 2);

  // --- staying logged in, and a disabled account
  await page.getByLabel('Title').fill('Draft');
  await page.reload();
  check('stays logged in and keeps the draft', await page.getByLabel('Title').waitFor({ timeout: 8000 }).then(async () => (await page.getByLabel('Title').inputValue()) === 'Draft', () => false));
  google.disabled = true;
  check('a disabled account is refused', (await call('/admin/send/start', hello, 'pastor-token')).status === 401);
  await page.reload();
  check('and is logged out of the app', await see('This account has been switched off.'), await page.innerText('body'));

  // --- turning off
  await page.goto(`${APP}/#/more`); await page.reload();
  await page.locator('.more__row', { hasText: 'Notifications' }).click();
  await tap('Turn off notifications');
  check('notifications turn off', (await see('Get church news')) && google.joined.size === 0);
  check('no errors in the app', errors.length === 0, errors.join('\n'));
} catch (e) {
  failures++;
  console.log('FAIL', e.message, helper.log.slice(-1500));
} finally {
  await browser?.close();
  server.close(); server.closeAllConnections();
  for (const p of [helper, web]) {
    if (process.platform === 'win32') try { execSync(`taskkill /pid ${p.pid} /T /F`, { stdio: 'ignore' }); } catch {}
    else p.kill();
  }
  await new Promise((r) => setTimeout(r, 500));
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
}
console.log(failures ? `${failures} failed` : 'All passed');
process.exit(failures ? 1 : 0);
