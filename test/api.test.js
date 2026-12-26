import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { client, startServer } from './helpers.js';
import { User } from '../server/models.js';

let app;
before(async () => { app = await startServer(); });
after(() => app.stop());

let n = 0;
const PASSWORD = 'Good-pass-1';
async function signUp(name, extra = {}) {
  const c = client(app.url); n++;
  const email = 'student' + n + '@g.bracu.ac.bd';
  const res = await c.post('/auth/register', { name, email, studentId: 'TEST-' + (1000 + n), password: PASSWORD, university: 'BRAC University', department: 'Architecture', academicYear: '2nd year', gender: 'Female', ...extra });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return Object.assign(c, { me: res.body, email });
}
const inDays = (d) => new Date(Date.now() + d * 86400000).toISOString();
const PROJECT = {
  title: 'Campus lost and found app', summary: 'A simple app to return lost things.', category: 'web', projectType: 'personal', status: 'active',
  description: 'Students lose things every week and the notice board is always full. We want a small web app where people post what they lost or found.',
  requiredSkills: ['React', 'Node.js'], requiredRoles: [{ id: 'r1', title: 'Frontend developer', count: 2 }], experienceLevel: 'Intermediate', collabMethod: 'Hybrid',
  budget: null, deadline: inDays(20), duration: '1 month', deliverables: ['Web app'], requirements: [], notes: ''
};
const PROPOSAL = {
  role: 'Frontend developer', relevantSkills: ['React'], introduction: 'I am a second-year student who builds React sites.',
  experience: 'Two club websites and one hackathon app.', contribution: 'All the screens, about eight hours a week.', motivation: 'I lose my umbrella every single month.'
};
const post = async (c, extra) => { const r = await c.post('/projects', { ...PROJECT, ...extra }); assert.equal(r.status, 201, JSON.stringify(r.body)); return r.body; };

test('sign up, log out, log in', async () => {
  const c = await signUp('Rina Akter');
  assert.equal(c.me.email, c.email);
  assert.ok(!('passwordHash' in c.me) && !('password' in c.me) && !('settings' in c.me));
  assert.equal((await c.get('/bootstrap')).body.counts.notifications, 1);
  await c.post('/auth/logout');
  assert.equal((await c.get('/bootstrap')).body.me, null);
  assert.equal(c.jar.size, 0);
  assert.equal((await c.post('/auth/login', { email: c.email, password: 'nope-nope-1' })).status, 400);
  const ok = await c.post('/auth/login', { email: ' ' + c.email.toUpperCase(), password: PASSWORD, remember: false });
  assert.equal(ok.status, 200);
  assert.equal((await c.get('/bootstrap')).body.me.id, c.me.id);
});

test('session cookie is httpOnly and SameSite', async () => {
  const res = await client(app.url).post('/auth/register', { name: 'Cookie Test', email: 'cookie@x.edu', studentId: 'COOKIE-1', password: PASSWORD, university: 'BUET', department: 'English', academicYear: 'Masters', gender: 'Female' });
  const cookie = res.headers.getSetCookie().find((x) => x.startsWith('cc_session='));
  assert.match(cookie, /HttpOnly/); assert.match(cookie, /SameSite=Lax/);
});

test('registration rejects bad and duplicate details', async () => {
  const c = await signUp('First Person');
  const base = { name: 'Second Person', email: 'second@x.edu', studentId: 'UNIQUE-77', password: PASSWORD, university: 'BRAC University', department: 'English', academicYear: 'Masters', gender: 'Female' };
  const expect = async (patch, re) => { const r = await client(app.url).post('/auth/register', { ...base, ...patch }); assert.ok(r.status === 400 || r.status === 409, r.status); assert.match(r.body.error.message, re); };
  await expect({ email: c.email.toUpperCase() }, /email already exists/);
  await expect({ studentId: c.me.studentId.toLowerCase() }, /student ID is already registered/);
  await expect({ email: 'me@gmail.com' }, /university email/);
  await expect({ email: { $gt: '' } }, /Email/);
  await expect({ password: 'short' }, /8 characters/);
  await expect({ password: 'abcdefgh' }, /mix/);
  await expect({ university: 'Hogwarts' }, /university/);
  await expect({ name: undefined }, /Full name is required/);
  await expect({ gender: undefined }, /gender/);
  await expect({ gender: 'x' }, /gender/);
  const both = await Promise.all([1, 2].map(() => client(app.url).post('/auth/register', base)));
  assert.deepEqual(both.map((r) => r.status).sort(), [201, 409]);
});

test('others get a gender only when the drawn avatar needs it', async () => {
  const c = await signUp('Drawn Avatar'), other = await signUp('Someone Else', { gender: 'Prefer not to say' });
  const seen = async (id, by = client(app.url)) => (await by.get('/students/' + id)).body.gender;
  assert.equal(c.me.gender, 'Female');
  assert.equal(await seen(c.me.id), 'Female');
  assert.equal(await seen(other.me.id), null);
  assert.equal(await seen(other.me.id, other), 'Prefer not to say');
  const path = '/students/' + c.me.id;
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  assert.equal((await c.patch(path, { avatar: png })).body.gender, 'Female');
  assert.equal(await seen(c.me.id, other), null); // has a photo now
  assert.equal((await c.patch(path, { avatar: null, gender: 'Male' })).status, 200);
  assert.equal(await seen(c.me.id), 'Male');
  assert.equal((await c.patch(path, { gender: 'x' })).status, 400);
  assert.equal((await c.patch(path, { gender: null })).body.gender, null);
  await User.updateOne({ _id: 'stu-01' }, { $unset: { gender: 1 } }); // like databases seeded before the question existed
  assert.equal(await seen('stu-01'), 'Female');
});

test('sample accounts cannot be logged in to with the public demo password', async () => {
  for (const email of ['nafisa.rahman@g.bracu.ac.bd', 'jahidulislam42001@gmail.com', 'tasmia@cse.uiu.ac.bd']) {
    assert.equal((await client(app.url).post('/auth/login', { email, password: 'campus123' })).status, 400);
  }
});

test('repeated wrong passwords are slowed down', async () => {
  const c = client(app.url); let last;
  for (let i = 0; i < 11; i++) last = await c.post('/auth/login', { email: 'guess@x.edu', password: 'x' });
  assert.equal(last.status, 429);
});

test('requests from other websites are refused', async () => {
  const c = await signUp('Safe Person');
  assert.equal((await c.post('/auth/logout', {}, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await c.post('/auth/logout', {}, { origin: 'null' })).status, 403);
  assert.equal((await c.post('/auth/logout', {}, { origin: app.url })).status, 200);
});

test('changing the password signs out other browsers', async () => {
  const a = await signUp('Two Devices'); const b = client(app.url);
  await b.post('/auth/login', { email: a.email, password: PASSWORD });
  assert.equal((await a.post('/auth/password', { current: 'wrong-pass-1', next: 'Newer-pass-2' })).status, 400);
  assert.equal((await a.post('/auth/password', { current: PASSWORD, next: 'Newer-pass-2' })).status, 200);
  assert.equal((await a.get('/bootstrap')).body.me.id, a.me.id);
  assert.equal((await b.get('/bootstrap')).body.me, null);
  assert.equal((await b.post('/auth/login', { email: a.email, password: PASSWORD })).status, 400);
  assert.equal((await b.post('/auth/login', { email: a.email, password: 'Newer-pass-2' })).status, 200);
});

test('password reset says it is not available', async () => { assert.equal((await client(app.url).post('/auth/password-reset', { email: 'a@x.edu' })).status, 501); });

test('pages that need an account answer 401 without one', async () => {
  const c = client(app.url);
  for (const p of ['/settings', '/projects/mine', '/projects/recommended', '/projects/bookmarks', '/applications', '/notifications', '/conversations', '/projects/p-01/activity', '/projects/p-01/applications']) assert.equal((await c.get(p)).status, 401, p);
  assert.equal((await c.post('/projects', PROJECT)).status, 401);
  assert.equal((await c.get('/nothing-here')).status, 404);
});

test('profile: only the owner edits, and links and ids are checked', async () => {
  const a = await signUp('Profile Owner'), b = await signUp('Someone Else');
  const path = '/students/' + a.me.id;
  assert.equal((await b.patch(path, { bio: 'hacked' })).status, 403);
  const ok = await a.patch(path, { bio: 'I like maps.', skills: ['React', 'react', 'Go'], links: { github: 'https://github.com/a' }, isSample: true, passwordHash: 'x', completedProjects: 99 });
  assert.deepEqual([ok.body.bio, ok.body.skills, ok.body.completedProjects], ['I like maps.', ['React', 'Go'], 0]);
  assert.equal((await a.patch(path, { links: { github: 'javascript:alert(1)' } })).status, 400);
  assert.equal((await a.patch(path, { experience: [{ id: '"><img>', role: 'x', org: 'x', period: 'x' }] })).status, 400);
  assert.equal((await a.patch(path, { email: b.email })).status, 409);
  assert.equal((await a.patch(path, { email: 'me@gmail.com' })).status, 400);
  assert.ok(!('email' in (await b.get(path)).body), 'email stays private');
});

test('photos are stored separately, checked and cleaned up', async () => {
  const a = await signUp('Photo Person'); const path = '/students/' + a.me.id;
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const first = (await a.patch(path, { avatar: 'data:image/png;base64,' + png })).body.avatar;
  assert.match(first, /^\/api\/images\/img-/);
  const img = await client(app.url).get(first.replace('/api', ''));
  assert.equal(img.headers.get('content-type'), 'image/png'); assert.equal(img.body.toString('base64'), png);
  assert.equal((await a.patch(path, { avatar: first, bio: 'same photo' })).body.avatar, first);
  assert.equal((await a.patch(path, { avatar: 'data:image/svg+xml;base64,' + png })).status, 400);
  assert.equal((await a.patch(path, { avatar: 'data:image/jpeg;base64,' + png })).status, 400);
  assert.equal((await a.patch(path, { avatar: 'https://evil.example/x.png' })).status, 400);
  const b = await signUp('Photo Thief');
  assert.equal((await b.patch('/students/' + b.me.id, { avatar: first })).status, 400);
  assert.equal((await a.patch(path, { avatar: null })).body.avatar, null);
  assert.equal((await a.get(first.replace('/api', ''))).status, 404);
});

test('a project can have its own picture', async () => {
  const a = await signUp('Picture Owner'), b = await signUp('Picture Thief');
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const status = async (url) => (await client(app.url).get(url.replace('/api', ''))).status;
  assert.equal((await post(a)).picture, null);
  const p = await post(a, { picture: png }); const path = '/projects/' + p.id;
  assert.match(p.picture, /^\/api\/images\/img-/); assert.equal(await status(p.picture), 200);
  assert.equal((await client(app.url).get(path)).body.picture, p.picture, 'everyone sees it');
  assert.equal((await a.patch(path, { summary: PROJECT.summary, picture: p.picture })).body.picture, p.picture);
  assert.equal((await a.patch(path, { duration: '2 months' })).body.picture, p.picture, 'other changes leave it alone');
  await a.patch('/students/' + a.me.id, { avatar: png }); await a.patch('/students/' + a.me.id, { avatar: null });
  assert.equal(await status(p.picture), 200, 'profile photo changes leave it alone');
  for (const bad of ['https://evil.example/x.png', 'data:image/svg+xml;base64,AAAA', 'data:image/jpeg;base64,AAAA']) assert.equal((await a.patch(path, { picture: bad })).status, 400);
  assert.equal((await b.post('/projects', { ...PROJECT, picture: p.picture })).status, 400, 'nobody else can use the stored photo');
  assert.equal((await b.patch(path, { picture: null })).status, 403);
  const second = (await a.patch(path, { picture: png })).body.picture;
  assert.notEqual(second, p.picture); assert.deepEqual([await status(p.picture), await status(second)], [404, 200], 'the old photo is deleted');
  assert.equal((await a.patch(path, { picture: null })).body.picture, null); assert.equal(await status(second), 404);
  const third = (await a.patch(path, { picture: png })).body.picture;
  await a.del(path); assert.equal(await status(third), 404, 'the photo goes with the project');
});

test('profile visibility is enforced by the server', async () => {
  const a = await signUp('Hidden Person'), b = await signUp('Looking Person'), out = client(app.url); const path = '/students/' + a.me.id;
  await a.patch(path, { about: 'secret text', portfolio: [{ id: 'w1', title: 'Work', description: '', category: 'web' }] });
  const listed = async (c) => (await c.get('/students')).body.some((s) => s.id === a.me.id);
  await a.patch('/settings', { portfolioVisibility: 'private' });
  assert.deepEqual([(await b.get(path)).body.portfolio, (await a.get(path)).body.portfolio.length], [[], 1]);
  await a.patch('/settings', { profileVisibility: 'students' });
  assert.deepEqual([(await out.get(path)).body.profileHidden, (await b.get(path)).body.about, await listed(out), await listed(b)], ['students', 'secret text', false, true]);
  await a.patch('/settings', { profileVisibility: 'private' });
  const seen = (await b.get(path)).body;
  assert.deepEqual([seen.profileHidden, 'about' in seen, await listed(b), await listed(a)], ['private', false, false, true]);
});

test('drafts: visible to the owner only, and must be complete to publish', async () => {
  const a = await signUp('Draft Owner'), b = await signUp('Draft Reader');
  const d = await post(a, { status: 'draft', title: 'Idea', summary: '', description: '', requiredSkills: [], requiredRoles: [], deliverables: [] });
  assert.equal((await b.get('/projects/' + d.id)).status, 404);
  assert.equal((await b.put('/projects/' + d.id + '/bookmark')).status, 404);
  assert.equal((await a.get('/projects/' + d.id)).status, 200);
  const no = await a.patch('/projects/' + d.id, { status: 'active' });
  assert.equal(no.status, 400); assert.match(no.body.error.message, /before you can publish/);
  assert.equal((await a.patch('/projects/' + d.id, PROJECT)).body.status, 'active');
  assert.equal((await b.get('/projects/' + d.id)).status, 200);
  assert.equal((await a.post('/projects', { ...PROJECT, deadline: inDays(-1) })).status, 400);
  assert.equal((await b.patch('/projects/' + d.id, { title: 'Stolen project!!' })).status, 403);
  assert.equal((await b.del('/projects/' + d.id)).status, 403);
});

test('search and filters', async () => {
  const c = await signUp('Filter Person');
  const p = await post(c, { title: 'Zebra (crossing) counter', requiredSkills: ['Kotlin'], budget: { amount: 9000, unit: 'fixed' }, deadline: inDays(3) });
  const ids = async (q) => (await c.get('/projects?' + q)).body.map((x) => x.id);
  assert.deepEqual(await ids('q=' + encodeURIComponent('zebra (cross')), [p.id]);
  assert.ok((await ids('q=filter+person')).includes(p.id), 'by owner name');
  assert.ok((await ids('skills=kotlin&skills=Rust')).includes(p.id));
  assert.ok((await ids('paid=paid&deadline=7&types=personal&categories=web&departments=Architecture')).includes(p.id));
  assert.ok(!(await ids('paid=unpaid')).includes(p.id)); assert.ok(!(await ids('deadline=1')).includes(p.id));
  assert.equal((await c.get('/projects?sort=deadline')).status, 200);
  await c.put('/projects/' + p.id + '/bookmark'); await c.put('/projects/' + p.id + '/bookmark');
  assert.deepEqual(await ids('bookmarked=true'), [p.id]);
  await c.del('/projects/' + p.id + '/bookmark'); assert.deepEqual(await ids('bookmarked=true'), []);
  assert.deepEqual((await c.get('/students?q=.*')).body, [], 'regular expressions are treated as text');
  const both = (await c.get('/students?skills=react&skills=python')).body;
  assert.ok(both.length && both.every((s) => s.skills.includes('React') && s.skills.includes('Python')));
});

test('from application to finished team', async () => {
  const owner = await signUp('Team Owner'), dev = await signUp('Team Developer'), other = await signUp('Other Person');
  await dev.patch('/students/' + dev.me.id, { skills: ['React', 'Node.js'] });
  const p = await post(owner); const path = '/projects/' + p.id;
  assert.equal((await dev.get('/notifications')).body[0].type, 'match');
  assert.equal((await dev.get('/projects/recommended?limit=20')).body[0].match, 100);

  assert.equal((await owner.post(path + '/applications', PROPOSAL)).status, 400, 'not to your own project');
  assert.equal((await dev.post(path + '/applications', { ...PROPOSAL, role: 'CEO' })).status, 400);
  const twice = await Promise.all([1, 2].map(() => dev.post(path + '/applications', PROPOSAL)));
  assert.deepEqual(twice.map((r) => r.status).sort(), [201, 409], 'a double click applies once');
  const a = twice.find((r) => r.status === 201).body;
  assert.equal((await dev.get(path)).body.myApplication.id, a.id);
  assert.equal((await other.get(path)).body.myApplication, null);
  assert.equal((await other.get(path + '/applications')).status, 403);
  assert.equal((await owner.get(path + '/applications')).body[0].applicant.name, 'Team Developer');
  assert.equal((await owner.get('/notifications')).body[0].type, 'application');

  const set = (c, status, id = a.id) => c.patch('/applications/' + id, { status });
  assert.equal((await set(other, 'accepted')).status, 404);
  assert.equal((await set(dev, 'accepted')).status, 403, 'you cannot accept yourself');
  assert.equal((await set(owner, 'withdrawn')).status, 403);
  await set(dev, 'withdrawn');
  assert.equal((await set(owner, 'accepted')).status, 409, 'withdrawn applications cannot be accepted');
  const again = (await dev.post(path + '/applications', PROPOSAL)).body;
  assert.equal((await set(owner, 'accepted', again.id)).status, 200);
  assert.equal((await set(owner, 'rejected', again.id)).status, 409);
  assert.equal((await dev.get('/notifications')).body[0].type, 'accepted');

  const team = (await dev.get(path)).body;
  assert.deepEqual(team.teamMembers.map((m) => m.student.name), ['Team Owner', 'Team Developer']); assert.equal(team.seatsFilled, 1);
  assert.equal((await dev.post(path + '/milestones', { title: 'x', date: inDays(2) })).status, 403);
  await owner.post(path + '/milestones', { title: 'Later', date: inDays(9) });
  const ms = (await owner.post(path + '/milestones', { title: 'Sooner', date: inDays(2) })).body.milestones;
  assert.deepEqual(ms.map((m) => m.title), ['Sooner', 'Later']);
  assert.equal((await owner.patch(path + '/milestones/1', { done: true })).body.milestones[1].done, true);
  assert.equal((await owner.patch(path + '/milestones/7', { done: true })).status, 404);
  assert.deepEqual((await other.get(path)).body.milestones, [], 'milestones are for the team');
  assert.equal((await owner.patch(path + '/members/' + dev.me.id, { role: 'Designer' })).body.teamMembers[1].role, 'Designer');
  assert.equal((await other.get(path + '/activity')).status, 403);
  assert.ok((await dev.get(path + '/activity')).body.length >= 4);

  await owner.patch(path, { status: 'completed' });
  assert.equal((await dev.get('/students/' + dev.me.id)).body.completedProjects, 1);
  assert.equal((await other.get('/students/' + dev.me.id + '/projects')).body[0].id, p.id);
  assert.equal((await other.post(path + '/applications', PROPOSAL)).status, 400);

  await owner.patch(path, { status: 'active' });
  assert.equal((await owner.del(path + '/members/' + owner.me.id)).status, 400);
  assert.equal((await owner.del(path + '/members/' + dev.me.id)).body.teamMembers.length, 1);
  assert.equal((await dev.post(path + '/applications', PROPOSAL)).status, 201, 'a removed member may apply again');

  await other.put(path + '/bookmark');
  assert.equal((await owner.del(path)).status, 200);
  assert.deepEqual((await dev.get('/applications')).body, []);
  assert.deepEqual((await other.get('/projects/bookmarks')).body, []);
  assert.ok((await dev.get('/notifications')).body.every((x) => !(x.link || '').includes(p.id)));
});

test('invitations', async () => {
  const owner = await signUp('Inviting Owner'), guest = await signUp('Invited Guest'), quiet = await signUp('Quiet Person');
  const p = await post(owner); const invite = (c, id) => c.post('/projects/' + p.id + '/invitations', { studentId: id, role: 'Frontend developer', note: 'Join us' });
  assert.equal((await invite(guest, quiet.me.id)).status, 403);
  assert.equal((await invite(owner, guest.me.id)).status, 201);
  assert.equal((await invite(owner, guest.me.id)).status, 409);
  assert.match((await guest.get('/notifications')).body[0].description, /Inviting Owner invited you .*Join us/);
  await quiet.patch('/settings', { notifyInvites: false });
  await invite(owner, quiet.me.id);
  assert.ok((await quiet.get('/notifications')).body.every((x) => x.type !== 'invitation'));
  assert.equal((await invite(owner, 'stu-03')).status, 400, 'sample profiles cannot be invited');
});

test('messages and notifications belong to their owner', async () => {
  const a = await signUp('Asha Sen'), b = await signUp('Bilal Khan'), c = await signUp('Curious Cat');
  const send = (from, to, content) => from.post('/conversations/' + to.me.id + '/messages', { content });
  await send(a, b, 'Hello <b>'); await send(a, b, 'Are you there?');
  assert.equal((await send(a, a, 'me')).status, 400); assert.equal((await send(a, b, '   ')).status, 400);
  assert.equal((await a.post('/conversations/stu-03/messages', { content: 'hi' })).status, 400);
  const box = (await b.get('/conversations')).body;
  assert.deepEqual([box.length, box[0].unread, box[0].partner.name, box[0].last.content], [1, 2, 'Asha Sen', 'Are you there?']);
  assert.equal((await b.get('/notifications')).body.filter((x) => x.type === 'message').length, 1);
  const { body: list } = await b.get('/conversations/' + a.me.id + '/messages');
  assert.deepEqual(list.map((m) => m.content), ['Hello <b>', 'Are you there?']);
  assert.equal((await b.get('/conversations/' + a.me.id + '/messages?after=' + list[0].timestamp)).body.length, 1);
  assert.equal((await b.post('/conversations/' + a.me.id + '/read')).body.messages, 0);
  assert.deepEqual((await c.get('/conversations/' + a.me.id + '/messages')).body, []);

  const note = (await b.get('/notifications')).body[0];
  assert.equal((await c.patch('/notifications/' + note.id, { read: false })).status, 404);
  await c.del('/notifications/' + note.id); assert.ok((await b.get('/notifications')).body.some((x) => x.id === note.id));
  assert.equal((await b.patch('/notifications/' + note.id, { read: false })).body.read, false);
  await b.post('/notifications/read-all'); assert.equal((await b.get('/bootstrap')).body.counts.notifications, 0);
  await b.del('/notifications'); assert.deepEqual((await b.get('/notifications')).body, []);
});

test('sample records: listed, labelled, and closed to applications', async () => {
  const c = await signUp('Sample Reader');
  const p = (await c.get('/projects/p-03')).body; assert.equal(p.sample, true);
  assert.equal((await c.post('/projects/p-03/applications', PROPOSAL)).status, 409);
  assert.equal((await c.get('/projects/p-16')).status, 404, 'the sample draft stays hidden');
  const s = (await c.get('/students/stu-01')).body; assert.deepEqual([s.sample, s.completedProjects], [true, 7]);
  const own = (await c.get('/students/stu-uiu-02')).body; assert.deepEqual([own.sample, own.unclaimed], [false, true]);
  assert.equal((await c.get('/projects/featured')).body.length, 5);
  assert.deepEqual((await c.get('/health')).body, { ok: true, databaseConfigured: true, emailConfigured: false });
  assert.equal((await c.get('/stats')).body.categories.web >= 3, true);
});

test('the real students in the sample file can save their existing profile', async () => {
  const { profile, parse } = await import('../server/lib/schemas.js');
  const { sampleData } = await import('../server/reference.js');
  for (const s of sampleData().students) {
    const { avatar, portfolio, experience, achievements, skills, links, bio, about, name } = s;
    const out = parse(profile, { avatar, portfolio, experience, achievements, skills, links, bio, about, name });
    assert.equal(out.achievements.length, achievements.length);
    achievements.forEach((a, i) => Object.keys(a).forEach((k) => assert.deepEqual(out.achievements[i][k], a[k], s.id + '.' + k)));
  }
});

test('a real student’s profile takes no messages or invitations until they choose a password', async () => {
  const c = await signUp('Eager Writer'), p = await post(c);
  const say = () => c.post('/conversations/stu-uiu-02/messages', { content: 'hi' });
  const res = await say(); assert.equal(res.status, 400); assert.match(res.body.error.message, /hasn’t started using/);
  assert.equal((await c.post('/projects/' + p.id + '/invitations', { studentId: 'stu-uiu-02', role: 'Frontend developer', note: '' })).status, 400);
  await User.updateOne({ _id: 'stu-uiu-02' }, { $set: { passwordHash: 'x' } });
  assert.equal((await say()).status, 201);
  await User.updateOne({ _id: 'stu-uiu-02' }, { $set: { passwordHash: null } });
});

test('student IDs are only shown to people who are logged in', async () => {
  const c = await signUp('Id Holder'), guest = client(app.url);
  assert.ok((await guest.get('/students')).body.every((s) => !('studentId' in s)));
  assert.equal('studentId' in (await guest.get('/students/' + c.me.id)).body, false);
  assert.equal((await c.get('/students/' + c.me.id)).body.studentId, c.me.studentId);
  assert.ok((await c.get('/students')).body.every((s) => s.studentId));
});

test('an unknown address gets the not-found page', async () => {
  const res = await fetch(app.url + '/no/such-page.html');
  assert.equal(res.status, 404); assert.match(await res.text(), /Page not found · CampusConnect/);
});

test('malformed requests get a clear 4xx', async () => {
  const res = await fetch(app.url + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{oops' });
  assert.equal(res.status, 400); assert.ok((await res.json()).error.message);
  assert.equal((await client(app.url).post('/auth/login', { email: { $ne: null }, password: { $ne: null } })).status, 400);
  assert.equal((await fetch(app.url + '/')).status, 200);
  for (const p of ['/server/app.js', '/.env', '/package.json', '/../package.json']) assert.equal((await fetch(app.url + p)).status, 404, p);
});

test('a draft can’t go live after its deadline, and odd search text is not an error', async () => {
  const me = await signUp('Late Drafter');
  const past = new Date(Date.now() - 3 * 86400000).toISOString();
  const draft = (await me.post('/projects', { ...PROJECT, status: 'draft', deadline: past })).body;
  assert.equal((await me.patch('/projects/' + draft.id, { status: 'active' })).status, 400);
  assert.equal((await me.patch('/projects/' + draft.id, { status: 'active', deadline: new Date(Date.now() + 5 * 86400000).toISOString() })).body.status, 'active');
  for (const path of ['/projects?q=%00', '/students?q=%00', '/projects?skills=%00']) assert.equal((await me.get(path)).status, 200, path);
});
