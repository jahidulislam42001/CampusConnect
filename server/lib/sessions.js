/** Cookie sessions stored in MongoDB: revocable, and no signing secret to configure. */
import { createHash, randomBytes } from 'node:crypto';
import { Session, User } from '../models.js';
import { unauthorized } from './errors.js';

const COOKIE = 'cc_session';
const HINT = 'cc_signed_in'; // readable by the page: "a session probably exists". Grants nothing.
const DAY = 86400000;
const sha = (token) => createHash('sha256').update(token).digest('hex');

function cookieOptions(req, maxAge) { return { httpOnly: true, sameSite: 'lax', secure: req.secure, path: '/', ...(maxAge ? { maxAge } : {}) }; }

/** remember: stay signed in for 30 days; otherwise until the browser closes (one day at most). admin: they logged in "As admin". */
export async function startSession(req, res, userId, remember, admin = false) {
  const token = randomBytes(32).toString('base64url');
  const life = remember ? 30 * DAY : DAY;
  await Session.create({ _id: sha(token), userId, admin, expiresAt: new Date(Date.now() + life) });
  const opts = cookieOptions(req, remember ? life : 0);
  res.cookie(COOKIE, token, opts);
  res.cookie(HINT, '1', { ...opts, httpOnly: false });
}

export async function endSession(req, res) {
  const token = req.cookies[COOKIE];
  if (token) await Session.deleteOne({ _id: sha(String(token)) });
  clearCookies(req, res);
}

function clearCookies(req, res) {
  const opts = cookieOptions(req);
  res.clearCookie(COOKIE, opts);
  res.clearCookie(HINT, { ...opts, httpOnly: false });
}

/** After a password change: sign out every other browser. */
export function endOtherSessions(req, userId) {
  return Session.deleteMany({ userId, _id: { $ne: sha(String(req.cookies[COOKIE] || '')) } });
}

/** Sets req.user (or null) for every API request. */
export async function loadUser(req, res, next) {
  req.user = null;
  req.sessionId = null;
  const token = req.cookies[COOKIE];
  if (token) {
    const session = await Session.findOne({ _id: sha(String(token)), expiresAt: { $gt: new Date() } }).lean();
    if (session) req.sessionId = session._id;
    if (session) req.user = await User.findOne({ _id: session.userId, bannedAt: null }).lean();
    if (req.user) req.user.adminSession = !!session.admin;
    if (!req.user) clearCookies(req, res);
    else if (Date.now() - req.user.lastActive > 5 * 60000) {
      req.user.lastActive = new Date();
      await User.updateOne({ _id: req.user._id }, { $set: { lastActive: req.user.lastActive } });
    }
  }
  next();
}

export function requireUser(req, res, next) { next(req.user ? undefined : unauthorized()); }
