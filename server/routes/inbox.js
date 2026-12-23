/** Notifications and one-to-one messages. */
import { Router } from 'express';
import { Message, Notification, User, pairKey } from '../models.js';
import { badRequest, notFound } from '../lib/errors.js';
import { notify } from '../lib/notify.js';
import { limit } from '../lib/rateLimit.js';
import { requireConfirmed } from '../lib/mail.js';
import { requireUser } from '../lib/sessions.js';
import * as present from '../lib/present.js';
import * as schemas from '../lib/schemas.js';

export async function unreadCounts(userId) {
  const [notifications, messages] = await Promise.all([
    Notification.countDocuments({ userId, read: false }), Message.countDocuments({ receiverId: userId, readAt: null })
  ]);
  return { notifications, messages };
}

export const notifications = Router();
notifications.use(requireUser);

notifications.get('/', async (req, res) => {
  res.json((await Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(200).lean()).map(present.notificationView));
});
notifications.post('/read-all', async (req, res) => {
  await Notification.updateMany({ userId: req.user._id, read: false }, { $set: { read: true } });
  res.json(true);
});
notifications.patch('/:id', async (req, res) => {
  const { read } = schemas.parse(schemas.notificationRead, req.body);
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { $set: { read } }, { returnDocument: 'after' }).lean();
  if (!n) throw notFound('Notification not found');
  res.json(present.notificationView(n));
});
notifications.delete('/', async (req, res) => { await Notification.deleteMany({ userId: req.user._id }); res.json(true); });
notifications.delete('/:id', async (req, res) => { await Notification.deleteOne({ _id: req.params.id, userId: req.user._id }); res.json(true); });

export const conversations = Router();
conversations.use(requireUser);

conversations.get('/', async (req, res) => {
  const me = req.user._id;
  const rows = await Message.aggregate([
    { $match: { $or: [{ senderId: me }, { receiverId: me }] } },
    { $sort: { timestamp: 1 } },
    { $group: { _id: '$pair', last: { $last: '$$ROOT' }, unread: { $sum: { $cond: [{ $and: [{ $eq: ['$receiverId', me] }, { $eq: ['$readAt', null] }] }, 1, 0] } } } },
    { $sort: { 'last.timestamp': -1 } }, { $limit: 200 }
  ]);
  const partnerOf = (m) => (m.senderId === me ? m.receiverId : m.senderId);
  const people = await User.find({ _id: { $in: rows.map((r) => partnerOf(r.last)) } }).lean();
  const byId = new Map(people.map((u) => [u._id, present.summary(u)]));
  res.json(rows.map((r) => ({ partner: byId.get(partnerOf(r.last)), last: present.messageView(r.last), unread: r.unread })).filter((c) => c.partner));
});

/** The latest 300 messages, or only those after ?after=<ISO date> when the page checks for new ones. */
conversations.get('/:partnerId/messages', async (req, res) => {
  const filter = { pair: pairKey(req.user._id, req.params.partnerId) };
  if (req.query.after !== undefined) {
    const after = new Date(String(req.query.after));
    if (Number.isNaN(+after)) throw badRequest('Invalid date.');
    filter.timestamp = { $gt: after };
  }
  const list = await Message.find(filter).sort({ timestamp: -1 }).limit(300).lean();
  res.json(list.reverse().map(present.messageView));
});

conversations.post('/:partnerId/read', async (req, res) => {
  const me = req.user._id, from = req.params.partnerId;
  await Promise.all([
    Message.updateMany({ pair: pairKey(me, from), receiverId: me, readAt: null }, { $set: { readAt: new Date() } }),
    Notification.updateMany({ userId: me, type: 'message', fromId: from, read: false }, { $set: { read: true } })
  ]);
  res.json(await unreadCounts(me));
});

conversations.post('/:partnerId/messages', requireConfirmed, async (req, res) => {
  const { content } = schemas.parse(schemas.message, req.body);
  const me = req.user, to = req.params.partnerId;
  if (to === me._id) throw badRequest('You can’t message yourself.');
  const partner = await User.findById(to).lean();
  if (!partner) throw notFound('Student not found');
  if (partner.bannedAt) throw badRequest('This account isn’t available any more, so nobody would read your message.');
  if (present.isUnattended(partner)) throw badRequest(partner.name + ' is a sample profile, so nobody would read your message.');
  if (present.isUnclaimed(partner)) throw badRequest(partner.name + ' hasn’t started using this account yet, so nobody would read your message.');
  await limit('message', me._id, 40, 60000, 'You’re sending messages very quickly. Wait a minute and try again.');
  const msg = await Message.create({ pair: pairKey(me._id, to), senderId: me._id, receiverId: to, content });
  // one notification per conversation until it is read
  if (!(await Notification.exists({ userId: to, type: 'message', fromId: me._id, read: false }))) {
    await notify(to, { type: 'message', title: 'New message from ' + me.name, description: content.length > 90 ? content.slice(0, 88) + '…' : content, link: 'messages.html?to=' + me._id, fromId: me._id });
  }
  res.status(201).json(present.messageView(msg.toObject()));
});
