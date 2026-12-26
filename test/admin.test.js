import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { client, startMailServer, startServer } from './helpers.js';
import { Activity, Admin, AdminLog, Application, EmailToken, Image, Message, Notification, Project, Session, User } from '../server/models.js';

let app, mail, boss;
const PASSWORD = 'Good-pass-1'; let n = 0;
before(async () => {
  mail = await startMailServer();
  Object.assign(process.env, { SMTP_HOST: 'localhost', SMTP_PORT: String(mail.port), SMTP_USER: 'site@example.com', SMTP_PASSWORD: 'x', SITE_URL: 'https://site.example/' });
  app = await startServer();
  boss = await adminUp('The Boss', 'boss@gmail.com');
});
after(async () => { await app.stop(); await mail.stop(); });

const logIn = (c, email, as) => c.post('/auth/login', { email, password: PASSWORD, as });
const forgot = (email) => client(app.url).post('/auth/admin-access', { email });
const signup = (email, name, password = PASSWORD) => client(app.url).post('/auth/admin-signup', { email, name, password });
const codeFor = (email) => mail.inbox.findLast((m) => m.to === email).text.match(/^Your code is (\d{6})/m)[1];
const enter = (ticket, code) => client(app.url).post('/auth/admin-signup/code', { ticket, code });
/** Signs up and enters the emailed code. */
const access = async (email, name, password) => { const r = await signup(email, name, password); return r.status === 200 ? enter(r.body.ticket, codeFor(email)) : r; };
const adminToken = (email) => mail.token(email, 'reset-password.html\\?as=admin');
const INBOX = 'jahidulislam42001@gmail.com'; // not the sending address
const reviewToken = () => mail.token(INBOX, 'admin-request.html\\?do=approve');
const decide = (token, approve) => client(app.url).post('/auth/admin-request/decide', { token, approve });
/** Signs up as an admin with a password, and is approved from the site's inbox. */
async function adminUp(name, email) {
  const c = client(app.url);
  assert.equal((await access(email, name)).status, 200);
  assert.equal((await decide(reviewToken(), true)).body.status, 'approved');
  const res = await logIn(c, email, 'admin'); assert.equal(res.status, 200, JSON.stringify(res.body));
  return Object.assign(c, { me: res.body, email });
}
async function signUp(name, email = 'adm' + (n + 1) + '@g.bracu.ac.bd', confirm = true) {
  const c = client(app.url); n++;
  const res = await c.post('/auth/register', { name, email, studentId: 'ADM-' + (1000 + n), password: PASSWORD, university: 'BRAC University', department: 'Architecture', academicYear: '2nd year', gender: 'Female' });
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

test('only admins open the admin panel', async () => {
  const student = await signUp('Plain Student'), sameEmail = await signUp('Same Address', 'both@uiu.ac.bd'), out = client(app.url);
  const calls = [['GET', '/overview'], ['GET', '/students'], ['GET', '/projects'], ['GET', '/log'], ['PATCH', '/me'], ['GET', '/records'], ['GET', '/records/students'], ['POST', '/records/students/delete'], ['POST', '/students/stu-03/ban'], ['DELETE', '/students/stu-03/ban'], ['DELETE', '/students/stu-03'],
    ['POST', '/students/stu-03/confirm-email'], ['POST', '/students/stu-03/password-link'], ['POST', '/projects/p-03/ban'], ['DELETE', '/projects/p-03/ban'], ['PATCH', '/projects/p-03'], ['DELETE', '/projects/p-03']];
  for (const [method, path] of calls) {
    const body = method === 'GET' ? undefined : { reason: 'Because I can', featured: true, name: 'Someone' };
    assert.equal((await out.call(method, '/admin' + path, body)).status, 401, path);
    for (const c of [student, sameEmail]) assert.equal((await c.call(method, '/admin' + path, body)).status, 403, path);
  }
  assert.equal((await student.get('/bootstrap')).body.me.admin, undefined);
  assert.equal((await boss.get('/admin/overview')).status, 200);
});

test('admin sign-up: password on the site, a code by email, then approval', async () => {
  let from = mail.inbox.length; const sent = () => mail.inbox.slice(from).map((m) => m.to), c = client(app.url), email = 'Second@example.com';
  assert.equal((await signup(email, 'Al')).status, 400); assert.equal((await signup(email, 'Second Admin', 'short')).status, 400); assert.equal((await client(app.url).post('/auth/admin-signup', { email, name: 'Second Admin' })).status, 400);
  const first = await signup(email, 'Second <b>Admin</b>'); assert.deepEqual(sent(), [email], 'the team isn’t asked before the address is confirmed');
  assert.equal(await Admin.countDocuments({ emailKey: 'second@example.com' }), 0);
  const code = codeFor(email), wrong = code === '000000' ? '111111' : '000000';
  assert.equal((await enter(first.body.ticket, wrong)).status, 400); assert.equal((await enter('x'.repeat(43), code)).status, 400);
  const entered = await enter(first.body.ticket, code); assert.equal(entered.body.status, 'pending'); assert.deepEqual(sent(), [email, INBOX]);
  assert.equal((await enter(first.body.ticket, code)).status, 400, 'a code works once');
  const html = mail.inbox.at(-1).text; assert.match(html, /do=approve#/); assert.match(html, /do=reject#/); assert.match(html, /Second@example\.com/); assert.match(html, /&#60;b&#62;Admin/); assert.ok(!html.includes(PASSWORD));

  const early = await logIn(c, email, 'admin'); assert.equal(early.status, 403); assert.match(early.body.error.message, /waiting for approval/);
  assert.equal((await c.post('/auth/login', { email, password: 'Wrong-pass-9', as: 'admin' })).status, 400);
  const token = reviewToken();
  for (let i = 0; i < 2; i++) { const r = await c.post('/auth/admin-request', { token }); assert.deepEqual([r.body.email, r.body.status], [email, 'pending'], 'opening the link changes nothing'); }
  assert.equal((await decide('x'.repeat(43), true)).status, 400); assert.equal((await c.post('/auth/admin-request/decide', { token })).status, 400);
  assert.equal((await decide(entered.body.ticket, true)).status, 400, 'the waiting ticket can’t approve anyone');
  assert.equal((await c.post('/auth/password-reset/finish', { token, next: PASSWORD, as: 'admin' })).status, 400, 'a review link sets no password');
  from = mail.inbox.length; assert.equal((await decide(token, true)).body.status, 'approved'); assert.deepEqual(sent(), [email]); assert.match(mail.inbox.at(-1).text, /login\.html\?as=admin/);
  assert.equal((await logIn(c, 'SECOND@example.com', 'admin')).body.admin, true, 'the password from signing up works');
  const l = await lastLog(); assert.deepEqual([l.action, l.targetType, l.adminName], ['approve-admin', 'admin', 'CampusConnect inbox']);

  assert.equal((await access(email, 'Someone Else', 'Other-pass-2')).body.status, 'exists'); assert.equal((await logIn(client(app.url), email, 'admin')).status, 200, 'signing up again changes nothing');
  from = mail.inbox.length; await forgot(email); assert.deepEqual(sent(), [email]); const link = adminToken(email), d = client(app.url);
  assert.equal((await decide(link, true)).status, 400); assert.equal((await d.post('/auth/password-reset/finish', { token: link, next: PASSWORD })).status, 400, 'not a student link');
  assert.equal((await d.post('/auth/password-reset/finish', { token: link, next: 'Other-pass-2', as: 'admin' })).status, 200);
  assert.equal((await d.get('/bootstrap')).body.me.email, email, 'choosing the password logs in'); assert.equal((await c.get('/bootstrap')).body.me, null, 'and signs out everywhere else');
  assert.equal((await d.post('/auth/password-reset/finish', { token: link, next: PASSWORD, as: 'admin' })).status, 400, 'works once');
  assert.equal((await decide(token, false)).body.status, 'rejected'); assert.equal((await lastLog()).action, 'remove-admin');
  assert.equal((await d.get('/bootstrap')).body.me, null, 'the same link takes the access away');
  assert.equal((await d.post('/auth/login', { email, password: 'Other-pass-2', as: 'admin' })).status, 400);
});

test('five wrong codes end a sign-up', async () => {
  const r = await signup('guess@gmail.com', 'Guessing Person'), code = codeFor('guess@gmail.com'), wrong = code === '000000' ? '111111' : '000000';
  for (let i = 0; i < 5; i++) assert.equal((await enter(r.body.ticket, wrong)).status, 400);
  assert.equal((await enter(r.body.ticket, code)).status, 400); assert.equal(await Admin.countDocuments({ emailKey: 'guess@gmail.com' }), 0);
});

test('an admin approved without a password chooses one on the site', async () => {
  await Admin.create({ name: 'Stuck Person', email: 'stuck@gmail.com', emailKey: 'stuck@gmail.com', status: 'approved' }); const c = client(app.url);
  assert.equal((await logIn(c, 'stuck@gmail.com', 'admin')).status, 400);
  const from = mail.inbox.length; assert.equal((await access('stuck@gmail.com', 'Stuck Person')).body.status, 'done');
  assert.ok(!mail.inbox.slice(from).some((m) => m.to === INBOX), 'no second approval'); assert.equal((await logIn(c, 'stuck@gmail.com', 'admin')).status, 200);
});

test('the sign-up page learns the decision', async () => {
  const ask = async (email) => (await access(email, 'Waiting Person')).body.ticket, status = async (ticket) => (await client(app.url).post('/auth/admin-access/status', { ticket })).body.status;
  const yes = await ask('wait-yes@gmail.com'), yesReview = reviewToken(), no = await ask('wait-no@gmail.com'), noReview = reviewToken();
  assert.deepEqual([await status(yes), await status(no), await status('x'.repeat(43))], ['pending', 'pending', 'pending']);
  assert.equal((await client(app.url).post('/auth/password-reset/finish', { token: yes, next: PASSWORD, as: 'admin' })).status, 400);
  await decide(yesReview, true); await decide(noReview, false); assert.deepEqual([await status(yes), await status(no)], ['done', 'rejected']);
});

test('a rejected admin request', async () => {
  await access('stranger@gmail.com', 'A Stranger'); const token = reviewToken();
  assert.equal((await decide(token, false)).body.status, 'rejected'); assert.match(mail.inbox.at(-1).text, /approved/); assert.equal(mail.inbox.at(-1).to, 'stranger@gmail.com');
  assert.equal((await logIn(client(app.url), 'stranger@gmail.com', 'admin')).status, 400);
  let sent = mail.inbox.length; assert.equal((await access('stranger@gmail.com', 'A Stranger')).body.status, 'rejected'); assert.ok(!mail.inbox.slice(sent).some((m) => m.to === INBOX), 'the team isn’t asked again');
  sent = mail.inbox.length; await forgot('stranger@gmail.com'); await forgot('nobody@gmail.com'); assert.equal(mail.inbox.length, sent);
  assert.equal((await decide(token, true)).body.status, 'approved', 'a mistake can be put right'); assert.ok(adminToken('stranger@gmail.com'));
});

test('an admin has a profile that only admins see', async () => {
  const mine = await adminUp('Profile Admin', 'profile-admin@gmail.com');
  const saved = await mine.patch('/admin/me', { avatar: PNG, jobTitle: 'Community manager', phone: '+880 1712 345678', university: 'BRAC University', department: '', bio: 'Hello', about: 'I help new students.', links: { github: 'https://github.com/x' }, status: 'pending', email: 'x@y.zz' });
  assert.equal(saved.status, 200, JSON.stringify(saved.body)); const p = (await mine.get('/bootstrap')).body.me;
  assert.deepEqual([p.jobTitle, p.phone, p.university, p.department, p.links.github, p.email], ['Community manager', '+880 1712 345678', 'BRAC University', '', 'https://github.com/x', 'profile-admin@gmail.com']);
  assert.match(p.avatar, /^\/api\/images\//); assert.equal((await mine.get(p.avatar.slice(4))).status, 200);
  assert.equal((await mine.patch('/admin/me', { name: 'Profile Admin 2' })).body.avatar, p.avatar, 'other fields stay');
  for (const bad of [{ phone: 'call me' }, { university: 'Nowhere' }, { links: { github: 'javascript:alert(1)' } }, { avatar: 'https://x.example/a.png' }, { name: '' }]) assert.equal((await mine.patch('/admin/me', bad)).status, 400, JSON.stringify(bad));
  assert.equal((await list('admins', 'profile-admin')).items[0].jobTitle, 'Community manager'); assert.equal((await client(app.url).get('/students/' + p.id)).status, 404);
  assert.equal((await mine.patch('/admin/me', { avatar: null })).body.avatar, null); assert.equal(await Image.countDocuments({ ownerId: p.id }), 0, 'the old photo is deleted');
  await mine.patch('/admin/me', { avatar: PNG }); await wipe('photos', { ids: [(await list('photos', 'Profile Admin 2')).items[0].id] }); assert.equal((await mine.get('/bootstrap')).body.me.avatar, null);
  await mine.patch('/admin/me', { avatar: PNG }); await wipe('admins', { ids: [p.id] }); assert.equal(await Image.countDocuments({ ownerId: p.id }), 0);
});

test('admin and student accounts are separate', async () => {
  const student = await signUp('Only Student'), c = client(app.url);
  assert.equal((await logIn(c, student.email, 'admin')).status, 400); assert.equal((await logIn(c, 'boss@gmail.com', 'student')).status, 400);
  assert.equal((await logIn(c, student.email, 'owner')).status, 400); assert.equal((await c.get('/bootstrap')).body.me, null);
  const both = await adminUp('Both Roles', 'both@uiu.ac.bd'); assert.equal((await both.get('/admin/overview')).status, 200);
  assert.equal((await logIn(both, 'both@uiu.ac.bd', 'student')).body.admin, undefined); assert.equal((await both.get('/admin/overview')).status, 403);

  assert.deepEqual((await boss.get('/bootstrap')).body.me, { id: boss.me.id, name: 'The Boss', email: 'boss@gmail.com', admin: true, avatar: null, skills: [], links: {}, jobTitle: '', phone: '', university: '', department: '', bio: '', about: '' });
  assert.equal((await boss.get('/students/' + boss.me.id)).status, 404); assert.equal((await boss.get('/admin/students?q=The+Boss')).body.total, 0);
  for (const path of ['/projects', '/projects?bookmarked=true', '/projects/p-03', '/students', '/students?excludeMe=true', '/students/stu-03', '/stats']) assert.equal((await boss.get(path)).status, 200, path);
  for (const [method, path, body] of [['POST', '/projects', PROJECT], ['POST', '/projects/p-03/applications', PROPOSAL], ['PUT', '/projects/p-03/bookmark'], ['PATCH', '/students/stu-03', { bio: 'x' }], ['GET', '/conversations'], ['GET', '/notifications'], ['GET', '/settings'], ['GET', '/stream'], ['POST', '/auth/confirm-email/send', {}]]) {
    assert.equal((await boss.call(method, path, body)).status, 403, path);
  }
  assert.equal((await boss.patch('/admin/me', { name: 'The Big Boss', email: 'x@y.zz' })).body.email, 'boss@gmail.com'); await boss.patch('/admin/me', { name: 'The Boss' });
  assert.equal((await boss.post('/auth/password', { current: PASSWORD, next: 'Newer-pass-1' })).status, 200);
  assert.equal((await boss.post('/auth/password', { current: 'Newer-pass-1', next: PASSWORD })).status, 200); assert.equal((await boss.get('/admin/overview')).status, 200);
});

test('lists: search, filters, pages, and no secrets', async () => {
  const a = await signUp('Zubaida Search');
  const find = async (q) => (await boss.get('/admin/students?' + q)).body;
  for (const q of ['q=zubaida', 'q=' + a.email, 'q=' + a.me.id, 'q=' + a.me.studentId]) assert.deepEqual((await find(q)).items.map((x) => x.id), [a.me.id], q);
  const row = (await find('q=zubaida')).items[0];
  assert.deepEqual([row.email, row.emailConfirmed, row.banned], [a.email, true, null]);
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
  assert.equal((await client(app.url).post('/auth/register', { name: 'Bad Again', email: bad.email, studentId: 'NEW-9999', password: PASSWORD, university: 'BUET', department: 'English', academicYear: 'Masters', gender: 'Female' })).status, 409);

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

test('helping a student who is locked out', async () => {
  const a = await signUp('Stuck Student', undefined, false); const path = '/admin/students/' + a.me.id;
  assert.equal((await boss.post(path + '/confirm-email')).body.emailConfirmed, true);
  assert.equal((await a.get('/bootstrap')).body.me.emailUnconfirmed, false);
  assert.equal((await boss.post(path + '/confirm-email')).status, 409);
  assert.equal((await boss.post(path + '/password-link')).status, 200);
  assert.equal((await client(app.url).post('/auth/password-reset/finish', { token: mail.token(a.email, 'reset-password.html'), next: 'Newer-pass-2' })).status, 200);
  assert.equal((await boss.post('/admin/students/stu-03/password-link')).status, 400, 'sample profiles have made-up addresses');
});

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const KINDS = ['students', 'projects', 'applications', 'messages', 'notifications', 'activity', 'photos', 'admins', 'sign-ins', 'links', 'log'];
const list = async (kind, q = '') => (await boss.get('/admin/records/' + kind + '?q=' + encodeURIComponent(q))).body;
const wipe = (kind, body) => boss.post('/admin/records/' + kind + '/delete', body);

test('the database view shows every kind of record and nothing private', async () => {
  const a = await signUp('Dina Data'), b = await signUp('Emon Entry');
  const p = await post(a, { title: 'A visible project' }), draft = await post(a, { status: 'draft', title: 'Zebra draft plan' });
  await a.post('/projects/' + draft.id + '/milestones', { title: 'Zebra milestone', date: PROJECT.deadline });
  await b.post('/projects/' + p.id + '/applications', PROPOSAL); await a.post('/conversations/' + b.me.id + '/messages', { content: 'zebra secret words' });
  await a.patch('/students/' + a.me.id, { avatar: PNG });

  const counts = (await boss.get('/admin/records')).body; assert.deepEqual(Object.keys(counts), KINDS);
  let everything = '';
  for (const kind of KINDS) { const r = await boss.get('/admin/records/' + kind); assert.equal(r.status, 200, kind); assert.equal(r.body.total, counts[kind], kind); everything += JSON.stringify(r.body) + JSON.stringify(await list(kind, 'zebra')); }
  const secret = [(await User.findById(a.me.id).lean()).passwordHash, (await Admin.findById(boss.me.id).lean()).passwordHash, ...(await Session.find().lean()).map((s) => s._id), ...(await EmailToken.find().lean()).map((t) => t._id), 'scrypt', 'zebra', 'Zebra', 'passwordHash', 'emailKey'];
  for (const s of secret) assert.ok(!everything.includes(s), 'leaks ' + s);

  const m = (await list('messages', 'dina')).items; assert.equal(m.length, 1); assert.deepEqual([m[0].senderId, m[0].hidden, 'content' in m[0]], [a.me.id, ['content'], false]);
  for (const [kind, q] of [['messages', 'zebra'], ['projects', 'zebra'], ['notifications', 'zebra'], ['activity', 'zebra']]) assert.equal((await list(kind, q)).total, 0, kind + ' can’t be searched by private text');
  const note = (await list('notifications', 'Emon')).items.find((x) => x.type === 'message'); assert.deepEqual([note.hidden, note.description], [['description'], undefined]);
  const d = (await list('projects', draft.id)).items[0]; assert.deepEqual([d.title, d.status, d.ownerId, d.hidden.includes('title')], [undefined, 'draft', a.me.id, true]);
  const s = (await list('students', 'Dina Data')).items[0]; assert.deepEqual([s.email, s.university, s.hidden], [a.email, 'BRAC University', ['password']]);
  const app1 = await list('applications', 'emon'); assert.equal(app1.items[0].introduction, PROPOSAL.introduction); assert.deepEqual([app1.names[b.me.id], app1.names[p.id]], ['Emon Entry', 'A visible project']);
  assert.equal((await boss.get('/admin/records/ratelimits')).status, 404); assert.equal((await boss.get('/admin/records/constructor')).status, 404);
});

test('deleting picked records', async () => {
  const a = await signUp('Farah Fields'), b = await signUp('Gazi Gone'), p = await post(a, { title: 'Stays after this' });
  await b.post('/projects/' + p.id + '/applications', PROPOSAL);
  for (const text of ['one', 'two', 'three']) await a.post('/conversations/' + b.me.id + '/messages', { content: text });
  const m = (await list('messages', a.me.id)).items; assert.equal(m.length, 3);
  assert.equal((await wipe('messages', { ids: m.slice(0, 2).map((x) => x.id) })).body.deleted, 2);
  assert.equal((await b.get('/conversations/' + a.me.id + '/messages')).body.length, 1);
  assert.deepEqual((({ action, targetType, targetName }) => [action, targetType, targetName])(await lastLog()), ['delete', 'data', '2 messages']);
  assert.equal((await wipe('messages', { ids: [m[0].id] })).status, 404);

  const saved = await a.patch('/students/' + a.me.id, { avatar: PNG, achievements: [{ id: 'c1', title: 'A prize', year: '2026', photos: [PNG] }], portfolio: [{ id: 'w1', title: 'Old work', description: '', category: 'web', thumb: PNG }] }); assert.equal(saved.status, 200, JSON.stringify(saved.body));
  const shown = await post(a, { picture: PNG }); assert.match(shown.picture, /^\/api\/images\//);
  const photos = (await list('photos', 'Farah')).items; assert.equal(photos.length, 4);
  assert.equal((await wipe('photos', { ids: photos.map((x) => x.id) })).body.deleted, 4);
  assert.equal((await a.get('/projects/' + shown.id)).body.picture, null); await a.del('/projects/' + shown.id);
  const u = await User.findById(a.me.id).lean(); assert.deepEqual([u.avatar, u.portfolio[0].thumb, u.portfolio[0].title, u.achievements[0].photos], [null, null, 'Old work', []]);

  const signIn = (await list('sign-ins', b.email)).items; assert.equal(signIn.length, 1);
  await wipe('sign-ins', { ids: [signIn[0].id] }); assert.equal((await b.get('/bootstrap')).body.me, null); assert.ok((await a.get('/bootstrap')).body.me);
  await wipe('students', { ids: [b.me.id] }); assert.equal(await Application.countDocuments({ applicantId: b.me.id }), 0);
  assert.deepEqual([(await lastLog()).targetType, (await lastLog()).targetName], ['student', 'Gazi Gone']);
  await wipe('projects', { ids: [p.id] }); assert.equal((await a.get('/projects/' + p.id)).status, 404); assert.ok((await a.get('/notifications')).body.some((x) => /deleted by an admin/.test(x.title)));
  for (const body of [{}, { ids: [] }, { ids: [{ $ne: null }] }, { all: true }, { all: true, confirm: '' }, { ids: ['x'], all: true, confirm: 'delete messages' }]) assert.equal((await wipe('messages', body)).status, 400, JSON.stringify(body));
});

test('an admin can’t lock themselves in or out', async () => {
  const other = await adminUp('Other Admin', 'other-admin@gmail.com');
  assert.ok((await list('admins', 'boss@gmail.com')).items[0].kept); assert.equal((await wipe('admins', { ids: [boss.me.id] })).status, 404);
  const review = (await list('links', 'Other Admin')).items.find((x) => x.kind === 'admin-review'); assert.ok(review.kept); assert.equal((await wipe('links', { ids: [review.id] })).status, 404);
  await wipe('admins', { ids: [other.me.id] }); assert.equal((await other.get('/admin/overview')).status, 401); assert.equal((await logIn(other, 'other-admin@gmail.com', 'admin')).status, 400);
  assert.equal((await wipe('sign-ins', { all: true, confirm: 'delete sign-ins' })).status, 200); assert.equal(await Session.countDocuments(), 1); assert.equal((await boss.get('/admin/overview')).status, 200);
});

test('clearing a whole kind needs the words typed', async () => {
  const a = await signUp('Last Student'); await post(a);
  assert.equal((await wipe('students', { all: true, confirm: 'delete projects' })).status, 400); assert.ok(await User.countDocuments());
  const n = await Message.countDocuments(); if (n) assert.equal((await wipe('messages', { all: true, confirm: 'Delete messages ' })).body.deleted, n);
  await wipe('log', { all: true, confirm: 'delete log' }); assert.equal(await AdminLog.countDocuments(), 1, 'clearing the log is written down'); assert.match((await lastLog()).targetName, /^all \d+ log entr/);
  const total = await User.countDocuments(); assert.equal((await wipe('students', { all: true, confirm: 'delete students' })).body.deleted, total);
  assert.deepEqual([await User.countDocuments(), await Project.countDocuments(), await Application.countDocuments(), await Image.countDocuments()], [0, 0, 0, 0]);
  assert.equal((await boss.get('/admin/overview')).status, 200); assert.equal((await client(app.url).get('/projects')).status, 200);
});
