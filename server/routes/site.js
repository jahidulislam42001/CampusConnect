/** What every page needs on load, plus settings, landing-page figures and photos. */
import { Router } from 'express';
import { Image, LISTED, Project, User } from '../models.js';
import { actingAdmin } from '../lib/admin.js';
import { notFound } from '../lib/errors.js';
import { requireUser } from '../lib/sessions.js';
import * as present from '../lib/present.js';
import * as schemas from '../lib/schemas.js';
import { unreadCounts } from './inbox.js';

export const site = Router();

site.get('/bootstrap', async (req, res) => {
  const me = req.user;
  if (!me) return res.json({ me: null });
  if (actingAdmin(me)) return res.json({ me: present.admin(me), counts: {} });
  const [profile, counts] = await Promise.all([present.student(me, me), unreadCounts(me._id)]);
  res.json({ me: profile, counts });
});

site.get('/settings', requireUser, (req, res) => { res.json(req.user.settings); });
site.patch('/settings', requireUser, async (req, res) => {
  const patch = schemas.parse(schemas.settings, req.body);
  const set = Object.fromEntries(Object.entries(patch).map(([k, v]) => ['settings.' + k, v]));
  const user = Object.keys(set).length ? await User.findByIdAndUpdate(req.user._id, { $set: set }, { returnDocument: 'after' }).lean() : req.user;
  res.json(user.settings);
});

site.get('/stats', async (req, res) => {
  const [students, projects, collaborations, categories] = await Promise.all([
    User.countDocuments({ bannedAt: null }), Project.countDocuments({ status: { $ne: 'draft' }, ...LISTED }), Project.countDocuments({ status: 'completed', ...LISTED }),
    Project.aggregate([{ $match: { status: 'active', ...LISTED } }, { $group: { _id: '$category', n: { $sum: 1 } } }])
  ]);
  res.json({ students, projects, collaborations, categories: Object.fromEntries(categories.map((c) => [c._id, c.n])) });
});

site.get('/images/:id', async (req, res) => {
  const img = await Image.findById(req.params.id).lean();
  if (!img) throw notFound('Image not found');
  res.set({ 'Content-Type': img.type, 'Cache-Control': 'public, max-age=31536000, immutable', 'Content-Security-Policy': "default-src 'none'; sandbox" });
  res.send(Buffer.from(img.data.buffer));
});
