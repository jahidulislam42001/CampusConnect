import { Router } from 'express';
import { Activity, Application, LISTED, Notification, Project, User } from '../models.js';
import { ApiError, badRequest, conflict, forbidden, isDuplicateKey, notFound } from '../lib/errors.js';
import { actingAdmin } from '../lib/admin.js';
import { deleteImages, idsOf, storePicture } from '../lib/images.js';
import { deleteProjects } from '../lib/removal.js';
import { logActivity, notify, notifyMatches } from '../lib/notify.js';
import { limit } from '../lib/rateLimit.js';
import { contains, dhakaDay, equalsIgnoreCase } from '../lib/search.js';
import { CONFIRM_FIRST, needsConfirmation, requireConfirmed } from '../lib/mail.js';
import { requireUser } from '../lib/sessions.js';
import * as present from '../lib/present.js';
import * as schemas from '../lib/schemas.js';

export const projects = Router();
const HOUR = 3600000;

/** Loads a project the viewer may see. Drafts exist only for their owner, banned projects for their owner and admins. */
async function findProject(req) {
  const p = await Project.findById(req.params.id).lean();
  const mine = p && req.user && req.user._id === p.ownerId, banned = p && (p.bannedAt || p.ownerBanned);
  if (!p || (!mine && p.status === 'draft') || (!mine && banned && !actingAdmin(req.user))) throw notFound('This project doesn’t exist or was removed.');
  return p;
}
async function findOwnProject(req, message, evenBanned = false) {
  const p = await findProject(req);
  if (p.ownerId !== req.user._id) throw forbidden(message);
  if (p.bannedAt && !evenBanned) throw forbidden('An admin banned this project, so it can’t be changed. You can still delete it.');
  return p;
}
/** Applies an update to the owner's project and answers with the result. */
async function change(req, res, filter, update) {
  const p = await Project.findOneAndUpdate({ _id: req.params.id, ownerId: req.user._id, bannedAt: null, ...filter }, update, { returnDocument: 'after' }).lean();
  if (!p) throw conflict('This project changed in the meantime. Reload the page and try again.');
  res.json(await present.project(p, req.user));
}

/* ------------------------------------------------------------- Browsing */
projects.get('/', async (req, res) => {
  const f = schemas.parse(schemas.projectQuery, req.query);
  const and = [{ status: f.status, ...LISTED }];
  if (f.q) {
    const owners = await User.find({ name: contains(f.q) }, '_id').limit(500).lean();
    and.push({ $or: [...['title', 'summary', 'description', 'requiredSkills'].map((k) => ({ [k]: contains(f.q) })), { ownerId: { $in: owners.map((u) => u._id) } }] });
  }
  if (f.categories.length) and.push({ category: { $in: f.categories } });
  if (f.types.length) and.push({ projectType: { $in: f.types } });
  if (f.skills.length) and.push({ requiredSkills: { $in: f.skills.map(equalsIgnoreCase) } });
  if (f.paid === 'paid') and.push({ 'budget.amount': { $gt: 0 } });
  if (f.paid === 'unpaid') and.push({ 'budget.amount': { $not: { $gt: 0 } } });
  if (f.deadline !== 'any') and.push({ deadline: { $gte: dhakaDay(0), $lt: dhakaDay(f.deadline + 1) } });
  if (f.bookmarked) and.push({ _id: { $in: req.user ? req.user.bookmarks : [] } });
  let list = await Project.find({ $and: and }).sort({ createdAt: -1 }).limit(500).lean();
  list = await present.projects(list, req.user);
  if (f.departments.length) list = list.filter((p) => p.owner && f.departments.includes(p.owner.department));
  const amount = (p) => (p.budget && p.budget.amount) || 0;
  const sorters = {
    deadline: (a, b) => a.deadline - b.deadline, applicants: (a, b) => a.applicants - b.applicants,
    budget: (a, b) => amount(b) - amount(a), match: (a, b) => (b.match || 0) - (a.match || 0)
  };
  if (sorters[f.sort]) list.sort(sorters[f.sort]);
  res.json(list);
});

/** Hand-picked projects first, topped up with the newest ones. */
projects.get('/featured', async (req, res) => {
  const list = await Project.find({ status: 'active', ...LISTED }).sort({ featured: -1, createdAt: -1 }).limit(5).lean();
  res.json(await present.projects(list, req.user));
});

projects.get('/mine', requireUser, async (req, res) => {
  res.json(await present.projects(await Project.find({ ownerId: req.user._id }).sort({ createdAt: -1 }).lean(), req.user));
});

projects.get('/bookmarks', requireUser, async (req, res) => {
  const list = await Project.find({ _id: { $in: req.user.bookmarks }, status: { $ne: 'draft' }, ...LISTED }).sort({ createdAt: -1 }).lean();
  res.json(await present.projects(list, req.user));
});

projects.get('/recommended', requireUser, async (req, res) => {
  const limitTo = Math.min(20, Math.max(1, Number(req.query.limit) || 4));
  const open = await Project.find({ status: 'active', ...LISTED, deadline: { $gte: dhakaDay(0) }, 'teamMembers.studentId': { $ne: req.user._id }, ownerId: { $ne: req.user._id } }).sort({ createdAt: -1 }).limit(500).lean();
  open.sort((a, b) => present.matchScore(b, req.user) - present.matchScore(a, req.user) || a.deadline - b.deadline);
  res.json(await present.projects(open.slice(0, limitTo), req.user));
});

projects.get('/:id', async (req, res) => { res.json(await present.project(await findProject(req), req.user)); });

/* ----------------------------------------------------- Posting and editing */
projects.post('/', requireUser, requireConfirmed, async (req, res) => {
  const data = schemas.parse(schemas.projectCreate, req.body);
  if (data.status === 'active') { schemas.checkPublishable(data); checkDeadline(data.deadline); }
  await limit('project', req.user._id, 20, HOUR);
  data.picture = await storePicture(req.user._id, null, data.picture);
  const p = (await Project.create({
    ...data, ownerId: req.user._id, publishedAt: data.status === 'active' ? new Date() : null,
    teamMembers: [{ studentId: req.user._id, role: 'Project lead', isLeader: true }]
  })).toObject();
  if (p.status === 'active') await notifyMatches(p);
  res.status(201).json(await present.project(p, req.user));
});

function checkDeadline(d) { if (d < dhakaDay(1)) throw badRequest('Pick a deadline after today.'); }

projects.patch('/:id', requireUser, async (req, res) => {
  const p = await findOwnProject(req, 'Only the project owner can change this project.');
  const patch = schemas.parse(schemas.projectUpdate, req.body);
  const next = { ...p, ...patch };
  if (next.status === 'active') {
    schemas.checkPublishable(next);
    if (p.status === 'draft' || +next.deadline !== +p.deadline) checkDeadline(next.deadline); // a published project may keep a deadline that has passed
  }
  const firstTime = next.status === 'active' && !p.publishedAt;
  if (firstTime && needsConfirmation(req.user)) throw forbidden(CONFIRM_FIRST);
  if (firstTime) patch.publishedAt = new Date();
  if (patch.picture !== undefined) {
    if (patch.picture && patch.picture !== p.picture) await limit('project-picture', req.user._id, 40, HOUR);
    patch.picture = await storePicture(req.user._id, p.picture, patch.picture);
  }
  // matching on the old status means two clicks can't both count as "first published"
  const saved = await Project.findOneAndUpdate({ _id: p._id, status: p.status, bannedAt: null }, { $set: patch }, { returnDocument: 'after' }).lean();
  const replaced = patch.picture !== undefined && patch.picture !== p.picture;
  if (replaced) await deleteImages(p.ownerId, idsOf([saved ? p.picture : patch.picture])); // the old photo, or the new one if nothing was saved
  if (!saved) throw conflict('This project changed in the meantime. Reload the page and try again.');
  if (saved.status !== p.status) await logActivity(p._id, req.user._id, 'changed the status to ' + saved.status);
  if (firstTime) await notifyMatches(saved);
  res.json(await present.project(saved, req.user));
});

projects.delete('/:id', requireUser, async (req, res) => {
  const { _id } = await findOwnProject(req, 'Only the project owner can delete this project.', true);
  await deleteProjects([_id]);
  res.json(true);
});

projects.put('/:id/bookmark', requireUser, async (req, res) => {
  const p = await findProject(req);
  if (req.user.bookmarks.length >= 500) throw badRequest('You can save up to 500 projects.');
  await User.updateOne({ _id: req.user._id }, { $addToSet: { bookmarks: p._id } });
  res.json(true);
});
projects.delete('/:id/bookmark', requireUser, async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $pull: { bookmarks: req.params.id } });
  res.json(false);
});

/* ----------------------------------------------------------------- Team */
const LEADER_ONLY = 'Only the team leader can do this.';

projects.patch('/:id/members/:studentId', requireUser, async (req, res) => {
  const p = await findOwnProject(req, LEADER_ONLY);
  const { role } = schemas.parse(schemas.memberRole, req.body);
  const { studentId } = req.params;
  const student = await User.findById(studentId, 'name').lean();
  if (!student || !p.teamMembers.some((m) => m.studentId === studentId)) throw notFound('That student isn’t on the team.');
  await logActivity(p._id, req.user._id, 'assigned ' + student.name + ' the role ' + role);
  await change(req, res, { teamMembers: { $elemMatch: { studentId } } }, { $set: { 'teamMembers.$.role': role } });
});

projects.delete('/:id/members/:studentId', requireUser, async (req, res) => {
  const p = await findOwnProject(req, 'Only the team leader can remove members.');
  const { studentId } = req.params;
  if (studentId === p.ownerId) throw badRequest('The team leader can’t be removed.');
  const student = await User.findById(studentId, 'name').lean();
  if (!student || !p.teamMembers.some((m) => m.studentId === studentId)) throw notFound('That student isn’t on the team.');
  await Application.updateMany({ projectId: p._id, applicantId: studentId, status: 'accepted' }, { $set: { current: false } }); // they may apply again
  await logActivity(p._id, req.user._id, 'removed ' + student.name + ' from the team');
  await change(req, res, {}, { $pull: { teamMembers: { studentId } } });
});

projects.post('/:id/invitations', requireUser, requireConfirmed, async (req, res) => {
  const p = await findOwnProject(req, LEADER_ONLY);
  const { studentId, role, note } = schemas.parse(schemas.invitation, req.body);
  if (p.status !== 'active') throw badRequest('Publish the project before you invite people.');
  const student = await User.findById(studentId).lean();
  if (!student || student.bannedAt || present.hiddenReason(student, req.user)) throw notFound('Student not found');
  if (present.isUnattended(student)) throw badRequest(student.name + ' is a sample profile, so nobody would get the invitation.');
  if (present.isUnclaimed(student)) throw badRequest(student.name + ' hasn’t started using this account yet, so nobody would get the invitation.');
  if (p.teamMembers.some((m) => m.studentId === studentId)) throw conflict('This student is already on the team.');
  await limit('invite', req.user._id, 40, HOUR);
  if (await Notification.exists({ userId: studentId, type: 'invitation', projectId: p._id, read: false })) throw conflict(student.name + ' already has an unread invitation to this project.');
  await notify(studentId, {
    type: 'invitation', title: 'Team invitation', projectId: p._id, fromId: req.user._id, link: 'project.html?id=' + p._id,
    description: req.user.name + ' invited you to join ' + p.title + ' as ' + role + '.' + (note ? ' “' + note + '”' : '')
  });
  await logActivity(p._id, req.user._id, 'invited ' + student.name + ' to join as ' + role);
  res.status(201).json(true);
});

projects.post('/:id/milestones', requireUser, async (req, res) => {
  const p = await findOwnProject(req, LEADER_ONLY);
  const { title, date } = schemas.parse(schemas.milestone, req.body);
  if (p.milestones.length >= 50) throw badRequest('You can add up to 50 milestones.');
  await logActivity(p._id, req.user._id, 'added the milestone “' + title + '”');
  await change(req, res, {}, { $push: { milestones: { $each: [{ title, date, done: false }], $sort: { date: 1 } } } });
});

projects.patch('/:id/milestones/:index', requireUser, async (req, res) => {
  const p = await findOwnProject(req, LEADER_ONLY);
  const { done } = schemas.parse(schemas.milestoneDone, req.body);
  const m = /^\d{1,2}$/.test(req.params.index) && p.milestones[Number(req.params.index)];
  if (!m) throw notFound('Milestone not found');
  if (done && !m.done) await logActivity(p._id, req.user._id, 'marked “' + m.title + '” as done');
  const at = 'milestones.' + Number(req.params.index);
  await change(req, res, { [at + '.title']: m.title }, { $set: { [at + '.done']: done } }); // the title check catches a reordered list
});

projects.get('/:id/activity', requireUser, async (req, res) => {
  const p = await findProject(req);
  if (!p.teamMembers.some((m) => m.studentId === req.user._id)) throw forbidden('Only team members can see this.');
  const list = await Activity.find({ projectId: p._id }).sort({ createdAt: -1 }).limit(50).lean();
  const people = await User.find({ _id: { $in: [...new Set(list.map((a) => a.actorId))] } }).lean();
  const byId = new Map(people.map((u) => [u._id, present.summary(u)]));
  res.json(list.map(({ _id, ...a }) => ({ id: _id, ...a, actor: byId.get(a.actorId) || null })));
});

/* --------------------------------------------------- Applications to it */
projects.get('/:id/applications', requireUser, async (req, res) => {
  const p = await findOwnProject(req, 'Only the project owner can see applications.', true);
  const list = await Application.find({ projectId: p._id, status: { $ne: 'withdrawn' } }).sort({ createdAt: -1 }).lean();
  const people = await User.find({ _id: { $in: list.map((a) => a.applicantId) }, bannedAt: null }).lean();
  const byId = new Map(people.map((u) => [u._id, present.summary(u)]));
  res.json(list.map((a) => ({ ...present.applicationView(a), applicant: byId.get(a.applicantId) || null })).filter((a) => a.applicant));
});

projects.post('/:id/applications', requireUser, requireConfirmed, async (req, res) => {
  const p = await findProject(req);
  const me = req.user;
  const data = schemas.parse(schemas.application, req.body);
  if (p.isSample) throw new ApiError(409, 'sample', 'This is a sample project, so nobody would read your proposal.');
  if (p.status !== 'active' || p.bannedAt || p.ownerBanned || p.deadline < dhakaDay(0)) throw badRequest('Applications for this project are closed.');
  if (p.teamMembers.some((m) => m.studentId === me._id)) throw badRequest('You’re already on this team.');
  if (!p.requiredRoles.some((r) => r.title === data.role)) throw badRequest('Choose one of the project’s roles.');
  await limit('apply', me._id, 40, HOUR);
  const app = await Application.create({ ...data, projectId: p._id, applicantId: me._id })
    .catch((err) => { throw isDuplicateKey(err) ? conflict('You have already applied to this project.') : err; });
  await notify(p.ownerId, { type: 'application', title: 'New application on ' + p.title, description: me.name + ' applied as ' + data.role + '.', link: 'my-projects.html?project=' + p._id, projectId: p._id, fromId: me._id });
  res.status(201).json(present.applicationView(app.toObject()));
});
