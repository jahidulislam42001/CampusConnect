/**
 * Photos arrive as data URLs inside a profile update, from students and admins. They are stored on their
 * own and replaced with a /api/images/… address, so profiles stay small.
 */
import { Image, newId } from '../models.js';
import { badRequest } from './errors.js';

const MAX_BYTES = 1024 * 1024; // the page shrinks photos before sending them
const PREFIX = '/api/images/';
const SIGNATURES = {
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP',
  'image/gif': (b) => /^GIF8[79]a/.test(b.toString('latin1', 0, 6))
};

/** Students have photos in all three places, admins only a profile picture. */
const used = (u) => [u.avatar, ...(u.portfolio || []).map((w) => w.thumb), ...(u.achievements || []).flatMap((a) => a.photos || [])].filter(Boolean);

/** Checks every image in `patch`, stores the new ones, and returns the ids that `patch` stops using. */
export async function storeImages(user, patch) {
  const current = new Set(used(user));
  const fresh = [];
  const resolve = (value) => {
    if (!value) return null;
    if (current.has(value)) return value; // unchanged
    const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/]+=*)$/.exec(value);
    if (!m) throw badRequest('Use a JPG, PNG, WebP or GIF image.');
    const data = Buffer.from(m[2], 'base64');
    if (data.length > MAX_BYTES) throw badRequest('That image is too large. Choose one under 1 MB.');
    if (!SIGNATURES[m[1]](data)) throw badRequest('That file doesn’t look like a real image.');
    const _id = newId('img');
    fresh.push({ _id, ownerId: user._id, type: m[1], data });
    return PREFIX + _id;
  };
  if ('avatar' in patch) patch.avatar = resolve(patch.avatar);
  if (patch.portfolio) patch.portfolio.forEach((w) => { w.thumb = resolve(w.thumb); });
  if (patch.achievements) patch.achievements.forEach((a) => { if (a.photos) a.photos = a.photos.map(resolve).filter(Boolean); });
  if (fresh.length) await Image.insertMany(fresh);

  const kept = new Set(used({ ...user, ...patch }));
  return [...current].filter((url) => url.startsWith(PREFIX) && !kept.has(url)).map((url) => url.slice(PREFIX.length));
}

export function deleteImages(ownerId, ids) { return ids.length ? Image.deleteMany({ _id: { $in: ids }, ownerId }) : null; }
