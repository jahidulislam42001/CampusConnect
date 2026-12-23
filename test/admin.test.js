import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { client, startMailServer, startServer } from './helpers.js';
import { Activity, Application, Image, Message, Notification, Project, Session, User } from '../server/models.js';

let app, mail, boss;
const PASSWORD = 'Good-pass-1'; let n = 0;
before(async () => {
  mail = await startMailServer();
  Object.assign(process.env, { SMTP_HOST: 'localhost', SMTP_PORT: String(mail.port), SMTP_USER: 'site@example.com', SMTP_PASSWORD: 'x', SITE_URL: 'https://site.example/', ADMIN_EMAILS: 'Boss@uiu.ac.bd, second@uiu.ac.bd' });
  app = await startServer();
  boss = await signUp('The Boss', 'boss@uiu.ac.bd');
  assert.equal((await boss.get('/admin/overview')).status, 403, 'signing up never starts an admin session');
  assert.equal((await logIn(boss, 'boss@uiu.ac.bd', 'admin')).body.admin, true);
});
after(async () => { await app.stop(); await mail.stop(); });

const logIn = (c, email, as) => c.post('/auth/login', { email, password: PASSWORD, as });
async function signUp(name, email = 'adm' + (n + 1) + '@g.bracu.ac.bd', confirm = true) {
  const c = client(app.url); n++;
  const res = await c.post('/auth/register', { name, email, studentId: 'ADM-' + (1000 + n), password: PASSWORD, university: 'BRAC University', department: 'Architecture', academicYear: '2nd year' });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  if (confirm) await c.post('/auth/confirm-email', { token: mail.token(email, 'confirm-email.html') });
  return Object.assign(c, { me: res.body, email });
}
const PROJECT = {
  title: 'Shared notes for every course', summary: 'One place for all lecture notes.', category: 'web', projectType: 'personal', status: 'active',
  description: 'Notes are spread over many chat groups and get lost. We want one searchable place where students can add and find notes for each course.',
  requiredSkills: ['React'], requiredRoles: [{ id: 'r1', title: 'Developer', count: 2 }], experienceLevel: 'Intermediate', collabMethod: 'Hybrid',
  budget: null, deadline: new Date(Date.now() + 20 * 86400000).toISOString(), duration: '1 month', deliverables: ['Web app'], requirements: [], notes: ''
};
const PROPOSAL = { role: 'Developer', relevantSkills: ['React'], introduction: 'I am a second-year student who builds React sites.', experience: 'Two club websites and an app.', contribution: 'All screens, eight hours a week.', motivation: 'I lose my notes every semester.' };
const post = async (c, extra) => { const r = await c.post('/projects', { ...PROJECT, ...extra }); assert.equal(r.status, 201, JSON.stringify(r.body)); return r.body; };
const lastLog = async () => (await boss.get('/admin/log')).body.items[0];

test('only a confirmed address from ADMIN_EMAILS opens the admin panel', async () => {
  const student = await signUp('Plain Student'), squatter = await signUp('Not Second', 'second@uiu.ac.bd', false), out = client(app.url);
  const calls = [['GET', '/overview'], ['GET', '/students'], ['GET', '/projects'], ['GET', '/log'], ['POST', '/students/stu-03/ban'], ['DELETE', '/students/stu-03/ban'], ['DELETE', '/students/stu-03'],
    ['POST', '/students/stu-03/confirm-email'], ['POST', '/students/stu-03/password-link'], ['POST', '/projects/p-03/ban'], ['DELETE', '/projects/p-03/ban'], ['PATCH', '/projects/p-03'], ['DELETE', '/projects/p-03']];
  for (const [method, path] of calls) {
    const body = method === 'GET' ? undefined : { reason: 'Because I can', featured: true };
    assert.equal((await out.call(method, '/admin' + path, body)).status, 401, path);
    for (const c of [student, squatter]) assert.equal((await c.call(method, '/admin' + path, body)).status, 403, path);
  }
  assert.equal((await student.get('/bootstrap')).body.me.admin, undefined);
  assert.equal((await boss.get('/bootstrap')).body.me.admin, true);
  assert.equal((await student.get('/students/' + boss.me.id)).body.admin, undefined, 'others can’t tell who is an admin');
  assert.equal((await student.patch('/students/' + student.me.id, { email: 'second2@uiu.ac.bd', admin: true })).body.admin, undefined);
  assert.equal((await boss.post('/admin/students/' + squatter.me.id + '/confirm-email')).status, 403, 'an admin address can’t be confirmed by hand');
  assert.equal((await boss.get('/admin/overview')).status, 200);
});

test('logging in as a student or as an admin', async () => {
  const student = await signUp('Only Student'), c = client(app.url);
  const no = await logIn(c, student.email, 'admin'); assert.equal(no.status, 403); assert.match(no.body.error.message, /isn’t an admin/);
  assert.equal((await c.get('/bootstrap')).body.me, null, 'a refused login leaves nobody signed in');
  assert.equal((await c.post('/auth/login', { email: student.email, password: 'wrong-pass-1', as: 'admin' })).status, 400);
  assert.match((await logIn(c, 'second@uiu.ac.bd', 'admin')).body.error.message, /Confirm your email/);
  assert.equal((await logIn(c, student.email, 'owner')).status, 400);
  const asStudent = await logIn(c, 'boss@uiu.ac.bd', 'student'); assert.equal(asStudent.status, 200); assert.equal(asStudent.body.admin, undefined);
  assert.equal((await c.get('/admin/overview')).status, 403, 'an admin logged in as a student has no admin rights');
  assert.equal((await logIn(c, 'boss@uiu.ac.bd', 'admin')).status, 200); assert.equal((await c.get('/admin/overview')).status, 200);
  assert.equal((await c.patch('/students/' + boss.me.id, { bio: 'I run this site.' })).body.admin, true);
});

test('lists: search, filters, pages, and no secrets', async () => {
  const a = await signUp('Zubaida Search');
  const find = async (q) => (await boss.get('/admin/students?' + q)).body;
  for (const q of ['q=zubaida', 'q=' + a.email, 'q=' + a.me.id, 'q=' + a.me.studentId]) assert.deepEqual((await find(q)).items.map((x) => x.id), [a.me.id], q);
  const row = (await find('q=zubaida')).items[0];
  assert.deepEqual([row.email, row.emailConfirmed, row.banned, row.admin], [a.email, true, null, false]);
  assert.ok(!JSON.stringify(await find('')).includes('scrypt'));
  const first = await find('page=1'), second = await find('page=2');
  assert.equal(first.items.length, 20); assert.ok(first.pages >= 2 && !second.items.some((x) => first.items.some((y) => y.id === x.id)));
  assert.equal((await find('page=999')).page, first.pages);
  assert.ok((await find('status=sample')).items.every((x) => x.sample));
  assert.equal((await find('q=.*')).total, 0);
  const d = await post(a, { status: 'draft', title: 'Secret draft idea' });
  assert.equal((await boss.get('/admin/projects?q=secret+draft')).body.total, 0, 'drafts stay private');
  assert.equal((await boss.get('/projects/' + d.id)).status, 404);
  assert.equal((await boss.post('/admin/projects/' + d.id + '/ban', { reason: 'nope' })).status, 404);
});

test('banning a project hides it from everyone but its owner and admins', async () => {
  const owner = await signUp('Post Owner'), reader = await signUp('Post Reader'), late = await signUp('Late Reader');
  const p = await post(owner), path = '/projects/' + p.id, admin = '/admin' + path;
  await reader.put(path + '/bookmark');
  const application = (await reader.post(path + '/applications', PROPOSAL)).body;
  await boss.patch(admin, { featured: true });
  assert.equal((await reader.get('/projects/featured')).body[0].id, p.id);
  assert.equal((await boss.post(admin + '/ban', { reason: ' ' })).status, 400);
  const banned = await boss.post(admin + '/ban', { reason: 'It asks students for money' });
  assert.deepEqual([banned.status, banned.body.banned.reason, banned.body.featured], [200, 'It asks students for money', false]);
  assert.equal((await boss.post(admin + '/ban', { reason: 'Again please' })).status, 409);

  for (const list of ['/projects', '/projects/featured', '/projects/bookmarks', '/projects/recommended?limit=20', '/students/' + owner.me.id + '/projects']) assert.ok(!(await reader.get(list)).body.some((x) => x.id === p.id), list);
  assert.equal((await reader.get(path)).status, 404); assert.equal((await client(app.url).get(path)).status, 404);
  assert.equal((await late.post(path + '/applications', PROPOSAL)).status, 404);
  assert.equal((await boss.get(path)).body.banned.reason, 'It asks students for money');
  assert.equal((await reader.get('/applications')).body[0].project.banned.reason, '', 'the reason is for the owner');
  assert.equal((await owner.get(path)).body.banned.reason, 'It asks students for money');
  assert.equal((await owner.get('/projects/mine')).body[0].id, p.id);
  assert.match((await owner.get('/notifications')).body[0].description, /asks students for money/);
  for (const change of [{ title: 'A brand new title' }, { status: 'draft' }, { status: 'completed' }]) assert.equal((await owner.patch(path, change)).status, 403);
  assert.equal((await owner.patch('/applications/' + application.id, { status: 'accepted' })).status, 403);
  assert.equal((await owner.post(path + '/milestones', { title: 'x', date: PROJECT.deadline })).status, 403);
  assert.equal((await boss.patch(admin, { featured: true })).status, 400);

  assert.equal((await boss.del(admin + '/ban')).body.banned, null);
  assert.equal((await reader.get(path)).status, 200);
  assert.equal((await owner.patch(path, { status: 'completed' })).status, 200);
  await boss.post(admin + '/ban', { reason: 'Second time' });
  assert.equal((await owner.del(path)).status, 200, 'the owner may still delete it');
});

test('deleting a project tells its owner', async () => {
  const owner = await signUp('Deleted Owner'), reader = await signUp('Deleted Reader'); const p = await post(owner);
  await reader.post('/projects/' + p.id + '/applications', PROPOSAL);
  assert.equal((await boss.del('/admin/projects/' + p.id)).status, 200);
  assert.equal((await boss.del('/admin/projects/' + p.id)).status, 404);
  assert.equal((await owner.get('/projects/' + p.id)).status, 404);
  assert.deepEqual((await reader.get('/applications')).body, []);
  assert.match((await owner.get('/notifications')).body[0].title, /deleted by an admin/);
  const l = await lastLog(); assert.deepEqual([l.action, l.targetType, l.targetName, l.adminName], ['delete', 'project', PROJECT.title, 'The Boss']);
});

test('banning a student signs them out, hides them and their projects, and can be undone', async () => {
  const bad = await signUp('Bad Actor'), friend = await signUp('Good Friend'); const p = await post(bad), theirs = await post(friend, { title: 'A project by the friend' });
  const mine = (await bad.post('/projects/' + theirs.id + '/applications', PROPOSAL)).body;
  const path = '/admin/students/' + bad.me.id;
  const res = await boss.post(path + '/ban', { reason: 'Harassing other students' }); assert.equal(res.body.banned.reason, 'Harassing other students');
  assert.equal((await bad.get('/bootstrap')).body.me, null);
  const login = await client(app.url).post('/auth/login', { email: bad.email, password: PASSWORD });
  assert.equal(login.status, 403); assert.match(login.body.error.message, /banned.*Harassing other students/);
  assert.equal((await client(app.url).post('/auth/login', { email: bad.email, password: 'wrong-pass-1' })).status, 400, 'a stranger learns nothing');
  assert.equal((await friend.get('/students/' + bad.me.id)).status, 404); assert.equal((await boss.get('/students/' + bad.me.id)).status, 200);
  assert.ok(!(await friend.get('/students?q=bad+actor')).body.length);
  assert.ok(!(await friend.get('/projects')).body.some((x) => x.id === p.id)); assert.equal((await friend.get('/projects/' + p.id)).status, 404);
  assert.equal((await friend.post('/conversations/' + bad.me.id + '/messages', { content: 'hi' })).status, 400);
  assert.deepEqual((await friend.get('/projects/' + theirs.id + '/applications')).body, []);
  assert.equal((await friend.patch('/applications/' + mine.id, { status: 'accepted' })).status, 409);
  const before = mail.inbox.length; await client(app.url).post('/auth/password-reset', { email: bad.email }); assert.equal(mail.inbox.length, before);
  assert.equal((await client(app.url).post('/auth/register', { name: 'Bad Again', email: bad.email, studentId: 'NEW-9999', password: PASSWORD, university: 'BUET', department: 'English', academicYear: 'Masters' })).status, 409);

  assert.equal((await boss.del(path + '/ban')).body.banned, null);
  assert.equal((await bad.post('/auth/login', { email: bad.email, password: PASSWORD })).status, 200);
  assert.equal((await friend.get('/projects/' + p.id)).status, 200);
  assert.equal((await friend.patch('/applications/' + mine.id, { status: 'accepted' })).status, 200);
});

test('deleting a student removes everything of theirs and nothing else', async () => {
  const gone = await signUp('Leaving Person'), stays = await signUp('Staying Person'); const id = gone.me.id;
  const own = await post(gone), other = await post(stays, { title: 'A project that must stay' });
  const joined = (await gone.post('/projects/' + other.id + '/applications', PROPOSAL)).body; await stays.patch('/applications/' + joined.id, { status: 'accepted' });
  await stays.post('/projects/' + own.id + '/applications', PROPOSAL); await stays.put('/projects/' + own.id + '/bookmark');
  await gone.post('/conversations/' + stays.me.id + '/messages', { content: 'bye' }); await stays.post('/conversations/' + id + '/messages', { content: 'see you' });
  await gone.patch('/students/' + id, { avatar: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' });
  const students = await User.countDocuments(), projects = await Project.countDocuments();
  assert.equal((await boss.del('/admin/students/' + id)).status, 200);
  assert.deepEqual([await User.countDocuments(), await Project.countDocuments()], [students - 1, projects - 1]);
  assert.equal((await gone.get('/bootstrap')).body.me, null);
  const left = await Promise.all([Session.countDocuments({ userId: id }), Message.countDocuments({ $or: [{ senderId: id }, { receiverId: id }] }), Application.countDocuments({ $or: [{ applicantId: id }, { projectId: own.id }] }),
    Notification.countDocuments({ $or: [{ userId: id }, { fromId: id }, { projectId: own.id }] }), Activity.countDocuments({ actorId: id }), Image.countDocuments({ ownerId: id }), Project.countDocuments({ 'teamMembers.studentId': id })]);
  assert.deepEqual(left, [0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual((await stays.get('/projects/' + other.id)).body.teamMembers.map((m) => m.studentId), [stays.me.id]);
  assert.deepEqual([(await stays.get('/conversations')).body, (await stays.get('/projects/bookmarks')).body], [[], []]);
  assert.equal((await boss.del('/admin/students/' + id)).status, 404);
  assert.equal((await lastLog()).targetName, 'Leaving Person');
  await signUp('Leaving Person', gone.email); // the address is free again
});

test('admins are protected from each other and from themselves', async () => {
  const path = '/admin/students/' + boss.me.id;
  for (const r of [await boss.post(path + '/ban', { reason: 'Oops, me' }), await boss.del(path), await boss.del(path + '/ban')]) assert.equal(r.status, 403);
  process.env.ADMIN_EMAILS = 'someone@else.edu';
  assert.equal((await boss.get('/admin/overview')).status, 403, 'removing the address takes effect at once');
  process.env.ADMIN_EMAILS = 'boss@uiu.ac.bd';
});

test('helping a student who is locked out', async () => {
  const a = await signUp('Stuck Student', undefined, false); const path = '/admin/students/' + a.me.id;
  assert.equal((await boss.post(path + '/confirm-email')).body.emailConfirmed, true);
  assert.equal((await a.get('/bootstrap')).body.me.emailUnconfirmed, false);
  assert.equal((await boss.post(path + '/confirm-email')).status, 409);
  assert.equal((await boss.post(path + '/password-link')).status, 200);
  assert.equal((await client(app.url).post('/auth/password-reset/finish', { token: mail.token(a.email, 'reset-password.html'), next: 'Newer-pass-2' })).status, 200);
  assert.equal((await boss.post('/admin/students/stu-03/password-link')).status, 400, 'sample profiles have made-up addresses');
});
