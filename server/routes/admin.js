/** Admin panel: figures, student accounts, project posts, the database and a log of what admins did. */
import { Router } from 'express';
import { Admin, AdminLog, Application, EmailToken, Notification, Project, Session, User } from '../models.js';
import { badRequest, conflict, notFound } from '../lib/errors.js';
import { logAdmin, requireAdmin } from '../lib/admin.js';
import { deleteImages, storeImages } from '../lib/images.js';
import { limit } from '../lib/rateLimit.js';
import { limitMail, requireMail, sendLink } from '../lib/mail.js';
import { deleteProjects, deleteStudent } from '../lib/removal.js';
import { KINDS, count, picked, recordName, remove, searchFilter, views } from '../lib/records.js';
import { contains } from '../lib/search.js';
import * as present from '../lib/present.js';
import * as schemas from '../lib/schemas.js';

export const admin = Router();
admin.use(requireAdmin);

const PAGE_SIZE = 20, WEEK = 7 * 86400000;
/** Drafts are private to their owner, so admins only see what has been posted. */
const POSTED = { $or: [{ status: { $ne: 'draft' } }, { bannedAt: { $ne: null } }] };
const banView = (x) => (x.bannedAt ? { at: x.bannedAt, reason: x.banReason } : null);

async function page(Model, filter, sort, number, fields) {
  const total = await Model.countDocuments(filter);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE)), current = Math.min(number, pages); // the last page may have emptied
  const rows = await Model.find(filter, fields).sort(sort).skip((current - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean();
  return { rows, total, page: current, pages };
}

admin.get('/overview', async (req, res) => {
  const since = new Date(Date.now() - WEEK), real = { isSample: { $ne: true } };
  const samples = await Project.distinct('_id', { isSample: true });
  const [students, newStudents, bannedStudents, unconfirmed, sampleStudents, activeProjects, completedProjects, newProjects, bannedProjects, applications] = await Promise.all([
    User.countDocuments(real), User.countDocuments({ ...real, createdAt: { $gte: since } }), User.countDocuments({ bannedAt: { $ne: null } }),
    User.countDocuments({ emailVerifiedAt: null }), User.countDocuments({ isSample: true }),
    Project.countDocuments({ ...real, status: 'active', bannedAt: null }), Project.countDocuments({ ...real, status: 'completed', bannedAt: null }),
    Project.countDocuments({ ...real, publishedAt: { $gte: since } }), Project.countDocuments({ bannedAt: { $ne: null } }),
    Application.countDocuments({ status: 'pending', projectId: { $nin: samples } })
  ]);
  res.json({ students, newStudents, bannedStudents, unconfirmed, sampleStudents, activeProjects, completedProjects, newProjects, bannedProjects, pendingApplications: applications });
});

admin.get('/log', async (req, res) => {
  const { page: number } = schemas.parse(schemas.adminQuery, req.query);
  const { rows, ...rest } = await page(AdminLog, {}, { createdAt: -1, _id: 1 }, number);
  res.json({ ...rest, items: rows.map(({ _id, ...l }) => ({ id: _id, ...l })) });
});

/** Their own profile. The email stays the approved one. */
admin.patch('/me', async (req, res) => {
  const patch = schemas.parse(schemas.adminProfile, req.body);
  await limit('profile', req.user._id, 120, 3600000);
  const unused = await storeImages(req.user, patch);
  const saved = await Admin.findByIdAndUpdate(req.user._id, { $set: patch }, { returnDocument: 'after' }).lean();
  if (!saved) throw notFound('This account doesn’t exist any more.');
  await deleteImages(req.user._id, unused);
  res.json(present.admin(saved));
});

/* ------------------------------------------------------------- Students */
async function studentViews(users) {
  const counts = await Project.aggregate([{ $match: { ownerId: { $in: users.map((u) => u._id) }, ...POSTED } }, { $group: { _id: '$ownerId', n: { $sum: 1 } } }]);
  const owned = new Map(counts.map((c) => [c._id, c.n]));
  return users.map((u) => ({
    ...present.summary(u), email: u.email, studentId: u.studentId, createdAt: u.createdAt, emailConfirmed: !!u.emailVerifiedAt,
    banned: banView(u), projects: owned.get(u._id) || 0
  }));
}
const answerStudent = async (res, id) => { res.json((await studentViews([await User.findById(id).lean()]))[0]); };

/** The account an action is about. */
async function target(req) {
  const u = await User.findById(req.params.id).lean();
  if (!u) throw notFound('This account doesn’t exist any more.');
  return u;
}

admin.get('/students', async (req, res) => {
  const f = schemas.parse(schemas.adminQuery, req.query);
  const and = [{}];
  if (f.q) and.push({ $or: [{ _id: f.q }, ...['name', 'email', 'studentId', 'university', 'department'].map((k) => ({ [k]: contains(f.q) }))] });
  const by = { banned: { bannedAt: { $ne: null } }, unconfirmed: { emailVerifiedAt: null }, sample: { isSample: true }, real: { isSample: { $ne: true } } };
  if (by[f.status]) and.push(by[f.status]);
  const { rows, ...rest } = await page(User, { $and: and }, { createdAt: -1, _id: 1 }, f.page);
  res.json({ ...rest, items: await studentViews(rows) });
});

admin.post('/students/:id/ban', async (req, res) => {
  const { reason } = schemas.parse(schemas.adminReason, req.body);
  const u = await target(req);
  const saved = await User.updateOne({ _id: u._id, bannedAt: null }, { $set: { bannedAt: new Date(), banReason: reason } });
  if (!saved.modifiedCount) throw conflict(u.name + ' is already banned.');
  await Promise.all([Session.deleteMany({ userId: u._id }), EmailToken.deleteMany({ userId: u._id }), Project.updateMany({ ownerId: u._id }, { $set: { ownerBanned: true } })]);
  await logAdmin(req, 'ban', 'student', u, reason);
  await answerStudent(res, u._id);
});

admin.delete('/students/:id/ban', async (req, res) => {
  const u = await target(req);
  if (!u.bannedAt) throw conflict(u.name + ' isn’t banned.');
  await Project.updateMany({ ownerId: u._id }, { $set: { ownerBanned: false } });
  await User.updateOne({ _id: u._id }, { $set: { bannedAt: null, banReason: '' } });
  await logAdmin(req, 'unban', 'student', u);
  await answerStudent(res, u._id);
});

/** For students whose confirmation email never arrives. */
admin.post('/students/:id/confirm-email', async (req, res) => {
  const u = await target(req);
  const saved = await User.updateOne({ _id: u._id, emailKey: u.emailKey, emailVerifiedAt: null }, { $set: { emailVerifiedAt: new Date() } });
  if (!saved.modifiedCount) throw conflict('This email is already confirmed.');
  await logAdmin(req, 'confirm-email', 'student', u);
  await answerStudent(res, u._id);
});

/** Emails the student a link to choose a new password. The admin never sees it. */
admin.post('/students/:id/password-link', async (req, res) => {
  requireMail();
  const u = await target(req);
  if (present.isUnattended(u)) throw badRequest('This is a sample profile with a made-up address.');
  if (u.bannedAt) throw badRequest('Unban this student first.');
  await limitMail(u.emailKey, req.ip);
  await sendLink('reset', u);
  await logAdmin(req, 'password-link', 'student', u);
  res.json(true);
});

admin.delete('/students/:id', async (req, res) => {
  const u = await target(req);
  await deleteStudent(u._id);
  await logAdmin(req, 'delete', 'student', u);
  res.json(true);
});

/* ------------------------------------------------------------- Projects */
async function projectViews(list) {
  const [owners, counts] = await Promise.all([
    User.find({ _id: { $in: list.map((p) => p.ownerId) } }).lean(),
    Application.aggregate([{ $match: { projectId: { $in: list.map((p) => p._id) }, status: { $ne: 'withdrawn' } } }, { $group: { _id: '$projectId', n: { $sum: 1 } } }])
  ]);
  const byId = new Map(owners.map((u) => [u._id, u])), applied = new Map(counts.map((c) => [c._id, c.n]));
  return list.map((p) => {
    const owner = byId.get(p.ownerId);
    return {
      id: p._id, title: p.title, summary: p.summary, category: p.category, projectType: p.projectType, status: p.status, featured: p.featured, sample: p.isSample,
      createdAt: p.createdAt, deadline: p.deadline, applicants: applied.get(p._id) || 0, members: p.teamMembers.length,
      owner: owner ? present.summary(owner) : null, ownerBanned: !!(owner && owner.bannedAt), banned: banView(p)
    };
  });
}
const answerProject = async (res, p) => { res.json((await projectViews([p]))[0]); };

async function targetProject(req) {
  const p = await Project.findOne({ _id: req.params.id, ...POSTED }).lean();
  if (!p) throw notFound('This project doesn’t exist any more.');
  return p;
}
const tellOwner = (p, title, description, link) => !p.isSample && Notification.create({ userId: p.ownerId, type: 'admin', title, description, link });

admin.get('/projects', async (req, res) => {
  const f = schemas.parse(schemas.adminQuery, req.query);
  const and = [POSTED];
  if (f.q) {
    const owners = await User.find({ $or: [{ name: contains(f.q) }, { email: contains(f.q) }] }, '_id').limit(500).lean();
    and.push({ $or: [{ _id: f.q }, { title: contains(f.q) }, { summary: contains(f.q) }, { description: contains(f.q) }, { ownerId: { $in: [f.q, ...owners.map((u) => u._id)] } }] });
  }
  const by = { active: { status: 'active', bannedAt: null }, completed: { status: 'completed', bannedAt: null }, banned: { bannedAt: { $ne: null } }, featured: { featured: true }, sample: { isSample: true } };
  if (by[f.status]) and.push(by[f.status]);
  const { rows, ...rest } = await page(Project, { $and: and }, { createdAt: -1, _id: 1 }, f.page);
  res.json({ ...rest, items: await projectViews(rows) });
});

admin.post('/projects/:id/ban', async (req, res) => {
  const { reason } = schemas.parse(schemas.adminReason, req.body);
  const p = await targetProject(req);
  const saved = await Project.findOneAndUpdate({ _id: p._id, bannedAt: null }, { $set: { bannedAt: new Date(), banReason: reason, featured: false } }, { returnDocument: 'after' }).lean();
  if (!saved) throw conflict('This project is already banned.');
  await tellOwner(p, 'Your project was banned by an admin', p.title + ' is hidden from other students. Reason: ' + reason, 'project.html?id=' + p._id);
  await logAdmin(req, 'ban', 'project', p, reason);
  await answerProject(res, saved);
});

admin.delete('/projects/:id/ban', async (req, res) => {
  const p = await targetProject(req);
  const saved = await Project.findOneAndUpdate({ _id: p._id, bannedAt: { $ne: null } }, { $set: { bannedAt: null, banReason: '' } }, { returnDocument: 'after' }).lean();
  if (!saved) throw conflict('This project isn’t banned.');
  await tellOwner(p, 'Your project is back', p.title + ' is visible again.', 'project.html?id=' + p._id);
  await logAdmin(req, 'unban', 'project', p);
  await answerProject(res, saved);
});

admin.patch('/projects/:id', async (req, res) => {
  const { featured } = schemas.parse(schemas.adminProject, req.body);
  const p = await targetProject(req);
  if (featured && (p.bannedAt || p.ownerBanned || p.status !== 'active')) throw badRequest('Only active projects can be featured.');
  const saved = await Project.findOneAndUpdate({ _id: p._id }, { $set: { featured } }, { returnDocument: 'after' }).lean();
  if (!saved) throw notFound('This project doesn’t exist any more.');
  if (featured !== p.featured) await logAdmin(req, featured ? 'feature' : 'unfeature', 'project', p);
  await answerProject(res, saved);
});

admin.delete('/projects/:id', async (req, res) => {
  const p = await targetProject(req);
  await deleteProjects([p._id]);
  await tellOwner(p, 'Your project was deleted by an admin', p.title + ' and its applications were removed.', 'my-projects.html');
  await logAdmin(req, 'delete', 'project', p);
  res.json(true);
});

/* ------------------------------------------------------------- Database */
function kindOf(req) {
  if (!Object.hasOwn(KINDS, req.params.kind)) throw notFound('There are no records of this kind.');
  return KINDS[req.params.kind];
}

admin.get('/records', async (req, res) => {
  const counts = await Promise.all(Object.entries(KINDS).map(async ([name, k]) => [name, await k.model.countDocuments({})]));
  res.json(Object.fromEntries(counts));
});

admin.get('/records/:kind', async (req, res) => {
  const kind = kindOf(req), f = schemas.parse(schemas.adminQuery, req.query);
  const { rows, ...rest } = await page(kind.model, await searchFilter(kind, f.q), { [kind.sort || 'createdAt']: -1, _id: 1 }, f.page, kind.fields.join(' '));
  res.json({ ...rest, ...(await views(kind, rows, req)) });
});

/** Can't be undone. The page asks first; deleting all of a kind also needs its name typed. */
admin.post('/records/:kind/delete', async (req, res) => {
  const kind = kindOf(req), name = req.params.kind, body = schemas.parse(schemas.adminDelete, req.body);
  if (body.all && body.confirm.trim().toLowerCase() !== 'delete ' + name) throw badRequest('Type “delete ' + name + '” to confirm.');
  const found = await picked(kind, body.all ? null : body.ids, req);
  if (!found.length) throw notFound(body.all ? 'There is nothing to delete.' : 'These records can’t be deleted, or they are already gone.');
  await remove(kind, found.map((r) => r._id));
  if (name === 'projects') await Promise.all(found.map((p) => tellOwner(p, 'Your project was deleted by an admin', p.title + ' and its applications were removed.', 'my-projects.html')));
  const type = { students: 'student', projects: 'project', admins: 'admin' }[name];
  if (type && !body.all) for (const r of found) await logAdmin(req, 'delete', type, { _id: r._id, name: recordName(r) });
  else await logAdmin(req, 'delete', 'data', { _id: name, name: (body.all ? 'all ' : '') + count(name, found.length) });
  res.json({ deleted: found.length });
});
