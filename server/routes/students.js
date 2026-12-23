import { Router } from 'express';
import { LISTED, Project, User } from '../models.js';
import { forbidden, notFound } from '../lib/errors.js';
import { actingAdmin } from '../lib/admin.js';
import { deleteImages, storeImages } from '../lib/images.js';
import { mailReady } from '../lib/mail.js';
import { limit } from '../lib/rateLimit.js';
import { requireUser } from '../lib/sessions.js';
import * as present from '../lib/present.js';
import * as schemas from '../lib/schemas.js';
import { accountConflict, sendConfirmation } from './auth.js';
import { contains, equalsIgnoreCase } from '../lib/search.js';

export const students = Router();

students.get('/', async (req, res) => {
  const f = schemas.parse(schemas.studentQuery, req.query);
  const and = [{ bannedAt: null }, { $or: [{ 'settings.profileVisibility': { $in: req.user ? ['public', 'students'] : ['public'] } }, ...(req.user ? [{ _id: req.user._id }] : [])] }];
  if (mailReady()) and.push({ $or: [{ emailVerifiedAt: { $ne: null } }, ...(req.user ? [{ _id: req.user._id }] : [])] }); // nobody is listed under an address they haven't confirmed
  if (f.q) and.push({ $or: ['name', 'department', 'university', 'bio', 'skills'].map((k) => ({ [k]: contains(f.q) })) });
  f.skills.forEach((s) => and.push({ skills: equalsIgnoreCase(s) }));
  if (f.departments.length) and.push({ department: { $in: f.departments } });
  if (f.categories.length) and.push({ interests: { $in: f.categories } });
  if (f.availability.length) and.push({ availability: { $in: f.availability } });
  if (f.excludeMe && req.user) and.push({ _id: { $ne: req.user._id } });
  const users = await User.find({ $and: and }).sort({ lastActive: -1 }).limit(500).lean();
  const list = await present.students(users, req.user);
  if (f.sort === 'experienced') list.sort((a, b) => b.experienceScore - a.experienceScore);
  if (f.sort === 'projects') list.sort((a, b) => b.completedProjects - a.completedProjects);
  res.json(list);
});

/** Banned accounts look deleted to everyone but admins. */
async function findStudent(req) {
  const user = await User.findById(req.params.id).lean();
  if (!user || (user.bannedAt && !actingAdmin(req.user))) throw notFound('Student not found');
  return user;
}

students.get('/:id', async (req, res) => {
  const user = await findStudent(req);
  const hidden = present.hiddenReason(user, req.user);
  res.json(hidden ? { ...present.summary(user), profileHidden: hidden } : await present.student(user, req.user));
});

/** Published projects this student is or was on. */
students.get('/:id/projects', async (req, res) => {
  const user = await findStudent(req);
  if (present.hiddenReason(user, req.user)) return res.json([]);
  const list = await Project.find({ 'teamMembers.studentId': user._id, status: { $ne: 'draft' }, ...LISTED }).sort({ createdAt: -1 }).lean();
  res.json(await present.projects(list, req.user));
});

students.patch('/:id', requireUser, async (req, res) => {
  const me = req.user;
  if (req.params.id !== me._id) throw forbidden('You can only edit your own profile.');
  const patch = schemas.parse(schemas.profile, req.body);
  await limit('profile', me._id, 120, 3600000);
  if (patch.email !== undefined) {
    if (patch.email.toLowerCase() !== me.emailKey) schemas.parse(schemas.uniEmail, patch.email);
    patch.emailKey = patch.email.toLowerCase();
    if (patch.emailKey !== me.emailKey) patch.emailVerifiedAt = null;
  }
  if (patch.studentId !== undefined) patch.studentIdKey = patch.studentId.toLowerCase();
  const unused = await storeImages(me, patch);
  const user = await User.findByIdAndUpdate(me._id, { $set: patch }, { returnDocument: 'after' }).lean()
    .catch((err) => { throw accountConflict(err, patch.university || me.university); });
  await deleteImages(me._id, unused);
  if (user.emailKey !== me.emailKey) await sendConfirmation(user, req.ip);
  res.json(await present.student(user, user));
});
