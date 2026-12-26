/**
 * Photos arrive as data URLs inside a profile or a project, from students and admins. They are stored on their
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

/** A new photo as a record for the Image collection, once its type, size and contents are checked. */
function toImage(value, ownerId) {
  const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/]+=*)$/.exec(value);
  if (!m) throw badRequest('Use a JPG, PNG, WebP or GIF image.');
  const data = Buffer.from(m[2], 'base64');
  if (data.length > MAX_BYTES) throw badRequest('That image is too large. Choose one under 1 MB.');
  if (!SIGNATURES[m[1]](data)) throw badRequest('That file doesn’t look like a real image.');
  return { _id: newId('img'), ownerId, type: m[1], data };
}

/** Checks every image in `patch`, stores the new ones, and returns the ids that `patch` stops using. */
export async function storeImages(user, patch) {
  const current = new Set(used(user));
  const fresh = [];
  const resolve = (value) => {
    if (!value) return null;
    if (current.has(value)) return value; // unchanged
    const img = toImage(value, user._id);
    fresh.push(img);
    return PREFIX + img._id;
  };
  if ('avatar' in patch) patch.avatar = resolve(patch.avatar);
  if (patch.portfolio) patch.portfolio.forEach((w) => { w.thumb = resolve(w.thumb); });
  if (patch.achievements) patch.achievements.forEach((a) => { if (a.photos) a.photos = a.photos.map(resolve).filter(Boolean); });
  if (fresh.length) await Image.insertMany(fresh);

  const kept = new Set(used({ ...user, ...patch }));
  return idsOf([...current].filter((url) => !kept.has(url)));
}

/** Stores a project's own picture if it is a new one. `current`: the address it has now. Returns the address to save, or null. */
export async function storePicture(ownerId, current, value) {
  if (!value) return null;
  if (value === current) return value; // unchanged
  const img = toImage(value, ownerId);
  await Image.create(img);
  return PREFIX + img._id;
}

/** The ids behind stored photo addresses; anything else is skipped. */
export const idsOf = (urls) => urls.filter((url) => url && url.startsWith(PREFIX)).map((url) => url.slice(PREFIX.length));

export function deleteImages(ownerId, ids) { return ids.length ? Image.deleteMany({ _id: { $in: ids }, ownerId }) : null; }
