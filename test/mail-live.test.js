import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { client, startMailServer, startServer } from './helpers.js';
import { EmailToken, User } from '../server/models.js';

let app, mail;
before(async () => {
  mail = await startMailServer();
  Object.assign(process.env, { SMTP_HOST: 'localhost', SMTP_PORT: String(mail.port), SMTP_USER: 'site@example.com', SMTP_PASSWORD: 'x', SITE_URL: 'https://site.example/' });
  app = await startServer();
});
after(async () => { await app.stop(); await mail.stop(); });

const PASSWORD = 'Good-pass-1'; let n = 0;
async function signUp(name) {
  const c = client(app.url); n++;
  const email = 'mail' + n + '@g.bracu.ac.bd';
  const res = await c.post('/auth/register', { name, email, studentId: 'MAIL-' + (1000 + n), password: PASSWORD, university: 'BRAC University', department: 'Architecture', academicYear: '2nd year', gender: 'Female' });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return Object.assign(c, { me: res.body, email });
}
const confirm = (c) => c.post('/auth/confirm-email', { token: mail.token(c.email, 'confirm-email.html') });
const confirmed = async (name) => { const c = await signUp(name); assert.equal((await confirm(c)).status, 200); return c; };

test('a new account is limited until its email is confirmed', async () => {
  const a = await signUp('New Student'), b = await confirmed('Old Student');
  assert.equal(a.me.emailUnconfirmed, true);
  const say = () => a.post('/conversations/' + b.me.id + '/messages', { content: 'hi' });
  for (const r of [await say(), await a.post('/projects', {}), await a.post('/projects/p-03/applications', {})]) { assert.equal(r.status, 403); assert.match(r.body.error.message, /Confirm your email/); }
  const listed = async (c) => (await c.get('/students')).body.some((s) => s.id === a.me.id);
  assert.deepEqual([await listed(b), await listed(a)], [false, true]);
  assert.match(mail.inbox.findLast((x) => x.to === a.email).text, /https:\/\/site\.example\/confirm-email\.html#/);
  assert.ok(!mail.inbox.some((x) => x.text.includes('New Student')), 'names stay out of emails');
  assert.equal((await client(app.url).post('/auth/confirm-email', { token: 'x'.repeat(43) })).status, 400);
  assert.equal((await confirm(a)).status, 200); assert.equal((await confirm(a)).status, 200, 'opening it twice is fine');
  assert.equal((await a.get('/bootstrap')).body.me.emailUnconfirmed, false);
  assert.equal((await say()).status, 201); assert.equal(await listed(b), true);
});

test('changing the address asks for a new confirmation, and old links stop working', async () => {
  const a = await confirmed('Moving Person'); await client(app.url).post('/auth/password-reset', { email: a.email });
  const oldReset = mail.token(a.email, 'reset-password.html'), oldConfirm = (await a.post('/auth/confirm-email/send'), mail.inbox.filter((x) => x.to === a.email)[0].text.match(/#([\w-]{43})/)[1]);
  const res = await a.patch('/students/' + a.me.id, { email: 'moved@x.edu' });
  assert.equal(res.body.emailUnconfirmed, true);
  assert.equal((await a.post('/auth/confirm-email', { token: oldConfirm })).status, 400);
  assert.equal((await a.post('/auth/password-reset/finish', { token: oldReset, next: 'Newer-pass-2' })).status, 400);
  a.email = 'moved@x.edu'; assert.equal((await confirm(a)).status, 200);
});

test('forgot password: one use, signs out everywhere, proves the address', async () => {
  const a = await signUp('Forgetful Person'), out = client(app.url);
  assert.equal((await out.post('/auth/password-reset', { email: ' ' + a.email.toUpperCase() })).status, 200);
  const token = mail.token(a.email, 'reset-password.html'); assert.ok(token);
  assert.equal(await EmailToken.countDocuments({ _id: token }), 0, 'only a hash is stored');
  assert.equal((await out.post('/auth/confirm-email', { token })).status, 400, 'each link has one purpose');
  assert.equal((await out.post('/auth/password-reset/finish', { token, next: 'weak' })).status, 400);
  const both = await Promise.all([1, 2].map((i) => out.post('/auth/password-reset/finish', { token, next: 'Newer-pass-' + i })));
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 400]);
  assert.equal((await a.get('/bootstrap')).body.me, null);
  assert.equal((await out.post('/auth/login', { email: a.email, password: PASSWORD })).status, 400);
  const me = await out.post('/auth/login', { email: a.email, password: 'Newer-pass-' + (both[0].status === 200 ? 1 : 2) });
  assert.deepEqual([me.status, me.body.emailUnconfirmed], [200, false]);
});

test('expired links are refused', async () => {
  const a = await signUp('Late Person');
  await EmailToken.updateMany({ userId: a.me.id }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal((await confirm(a)).status, 400);
});

test('unknown and sample addresses get the same answer and no email', async () => {
  const before = mail.inbox.length;
  for (const email of ['nobody@x.edu', 'nafisa.rahman@g.bracu.ac.bd']) { const r = await client(app.url).post('/auth/password-reset', { email }); assert.deepEqual([r.status, r.body], [200, true]); }
  assert.equal(mail.inbox.length, before);
  assert.equal((await User.countDocuments({ passwordHash: null, emailVerifiedAt: null })), 0);
});

test('emails to one address are limited, and a failing mail server is reported', async () => {
  const c = client(app.url); let last;
  for (let i = 0; i < 6; i++) last = await c.post('/auth/password-reset', { email: 'many@x.edu' });
  assert.equal(last.status, 429);
  mail.refuse(true);
  const a = await signUp('Unlucky Person'); // the account is still created
  assert.equal((await a.post('/auth/confirm-email/send')).status, 502);
  mail.refuse(false); assert.equal((await a.post('/auth/confirm-email/send')).status, 200); assert.equal((await confirm(a)).status, 200);
});

/** Reads /api/stream like a browser does. */
async function listen(c) {
  const stop = new AbortController(), events = [];
  const res = await fetch(app.url + '/api/stream', { signal: stop.signal, headers: { cookie: [...c.jar].map(([k, v]) => k + '=' + v).join('; ') } });
  if (res.status !== 200) return { status: res.status, body: await res.json() };
  (async () => { const d = new TextDecoder(); for await (const chunk of res.body) events.push(d.decode(chunk, { stream: true })); })().catch(() => {});
  return { status: 200, type: res.headers.get('content-type'), text: () => events.join(''), stop: () => stop.abort() };
}
async function until(check, ms = 3000) { const t = Date.now(); while (!check()) { if (Date.now() - t > ms) throw new Error('timed out'); await new Promise((r) => setTimeout(r, 25)); } return Date.now() - t; }

test('live chat reaches both people and nobody else', async () => {
  const [a, b, other] = [await confirmed('Live Ali'), await confirmed('Live Bo'), await confirmed('Live Cy')];
  assert.equal((await listen(client(app.url))).status, 401);
  const [sa, sb, so] = await Promise.all([a, b, other].map(listen));
  assert.match(sa.type, /text\/event-stream/);
  await until(() => sb.text().includes('event: ready'));
  await a.post('/conversations/' + b.me.id + '/messages', { content: 'line one\nline two' });
  assert.ok(await until(() => sb.text().includes('line one\\nline two')) < 1500);
  await until(() => sa.text().includes('line one'));
  await new Promise((r) => setTimeout(r, 900));
  assert.equal(sb.text().split('line one').length, 2, 'delivered once'); assert.ok(!so.text().includes('line one'));
  assert.ok(!sb.text().includes('readAt'));
  sb.stop(); await b.post('/conversations/' + a.me.id + '/messages', { content: 'second' });
  await until(() => sa.text().includes('second'));
  sa.stop(); so.stop();
});
