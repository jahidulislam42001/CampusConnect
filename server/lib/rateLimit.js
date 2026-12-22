/** Counts attempts in MongoDB, because serverless instances don't share memory. */
import { RateLimit } from '../models.js';
import { isDuplicateKey, tooMany } from './errors.js';

export async function limit(name, who, max, windowMs, message) {
  const slot = Math.floor(Date.now() / windowMs);
  const bump = () => RateLimit.findOneAndUpdate(
    { _id: [name, who, slot].join(':') },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((slot + 1) * windowMs) } },
    { upsert: true, returnDocument: 'after' }).lean();
  const row = await bump().catch((err) => { if (isDuplicateKey(err)) return bump(); throw err; });
  if (row.count > max) throw tooMany(message || 'That’s a lot in a short time. Wait a few minutes and try again.');
}
