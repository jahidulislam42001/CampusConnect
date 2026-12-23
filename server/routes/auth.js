import { Router } from 'express';
import { Admin, EmailToken, Notification, Session, User } from '../models.js';
import { config } from '../config.js';
import { actingAdmin, isAdmin } from '../lib/admin.js';
import { ApiError, badRequest, conflict, forbidden, isDuplicateKey, unauthorized } from '../lib/errors.js';
import { hashPassword, verifyPassword } from '../lib/passwords.js';
import { expired, limitMail, mailReady, needsConfirmation, readToken, requireMail, sendLink } from '../lib/mail.js';
import { limit } from '../lib/rateLimit.js';
import { endOtherSessions, endSession, requireAccount, requireUser, startSession } from '../lib/sessions.js';
import * as schemas from '../lib/schemas.js';
import * as present from '../lib/present.js';

const MINUTE = 60000;
export const auth = Router();

/** Turns a unique-index error into the message for the field that clashed. */
export function accountConflict(err, university) {
  if (!isDuplicateKey(err)) return err;
  return conflict(err.keyPattern && err.keyPattern.emailKey ? 'An account with this email already exists.' : 'This student ID is already registered at ' + university + '.');
}

/** After signing up or changing the address. If it fails, the page offers to send it again. */
export async function sendConfirmation(user, ip) {
  if (!mailReady()) return;
  try { await limitMail(user.emailKey, ip); await sendLink('confirm', user); } catch (err) { if (!(err instanceof ApiError)) throw err; }
}

auth.post('/register', async (req, res) => {
  const { password, ...data } = schemas.parse(schemas.register, req.body);
  await limit('register', req.ip, 40, 60 * MINUTE); // generous: a whole campus can share one address
  const passwordHash = await hashPassword(password);
  const user = await User.create({ ...data, emailKey: data.email.toLowerCase(), studentIdKey: data.studentId.toLowerCase(), passwordHash })
    .catch((err) => { throw accountConflict(err, data.university); });
  await Notification.create({ userId: user._id, type: 'profile', title: 'Welcome to CampusConnect', description: 'Add your skills so the right projects can find you.', link: 'profile.html?edit=1' });
  await sendConfirmation(user, req.ip);
  await endSession(req, res);
  await startSession(req, res, user._id, true);
  const me = user.toObject();
  res.status(201).json(await present.student(me, me));
});

auth.post('/login', async (req, res) => {
  const { email, password, remember, as } = schemas.parse(schemas.login, req.body);
  const emailKey = email.trim().toLowerCase();
  const wait = 'Too many log-in attempts. Wait 15 minutes and try again.';
  await limit('login-ip', req.ip, 200, 15 * MINUTE, wait);
  await limit('login', req.ip + ':' + emailKey, 10, 15 * MINUTE, wait);
  if (as === 'admin') {
    const admin = await Admin.findOne({ emailKey }).lean();
    if (!(await verifyPassword(password, admin && admin.passwordHash)) || !isAdmin(admin)) {
      throw new ApiError(400, 'wrong_login', 'That email and password don’t match an admin account. If you’re a student, choose “As student”.');
    }
    await endSession(req, res);
    await startSession(req, res, admin._id, remember, true);
    return res.json(present.admin(admin));
  }
  const user = await User.findOne({ emailKey }).lean();
  if (!(await verifyPassword(password, user && user.passwordHash))) {
    throw new ApiError(400, 'wrong_login', 'That email and password don’t match an account. Check both and try again.');
  }
  if (user.bannedAt) throw forbidden('This account was banned by an admin. Reason: ' + user.banReason); // only shown to someone who knows the password
  await endSession(req, res);
  await startSession(req, res, user._id, remember);
  res.json(await present.student(user, user));
});

auth.post('/logout', async (req, res) => { await endSession(req, res); res.json(true); });

auth.post('/password', requireAccount, async (req, res) => {
  const { current, next } = schemas.parse(schemas.changePassword, req.body);
  await limit('password', req.user._id, 10, 15 * MINUTE);
  if (!(await verifyPassword(current, req.user.passwordHash))) throw badRequest('Your current password is incorrect.');
  const changed = await (actingAdmin(req.user) ? Admin : User).updateOne({ _id: req.user._id, passwordHash: req.user.passwordHash }, { $set: { passwordHash: await hashPassword(next) } });
  if (!changed.modifiedCount) throw unauthorized();
  await endOtherSessions(req, req.user._id);
  res.json(true);
});

/* ---- Links sent by email ---- */
/** Admin sign-up and forgotten admin passwords: emails approved addresses a link to choose a password. */
auth.post('/admin-access', async (req, res) => {
  requireMail();
  const { email, name } = schemas.parse(schemas.adminAccess, req.body);
  const emailKey = email.toLowerCase();
  if (!config.adminEmails.length) throw new ApiError(501, 'no_admins', 'Admin accounts aren’t open yet: no email has been approved.');
  await limitMail(emailKey, req.ip);
  if (config.adminEmails.includes(emailKey)) {
    await Admin.updateOne({ emailKey }, { $setOnInsert: { email, name: name || 'Admin' } }, { upsert: true, setDefaultsOnInsert: true }).catch((err) => { if (!isDuplicateKey(err)) throw err; });
    if (name) await Admin.updateOne({ emailKey, passwordHash: null }, { $set: { name } }); // signing up again corrects a typo
    await sendLink('admin', await Admin.findOne({ emailKey }).lean());
  }
  res.json(true); // the same answer for an address that isn't approved
});

auth.post('/password-reset', async (req, res) => {
  requireMail();
  const { email } = schemas.parse(schemas.emailOnly, req.body);
  const emailKey = email.toLowerCase();
  await limitMail(emailKey, req.ip);
  const user = await User.findOne({ emailKey }).lean();
  if (user && !user.bannedAt && !present.isUnattended(user)) await sendLink('reset', user); // sample profiles have made-up addresses
  res.json(true); // the same answer when there is no such account
});

auth.post('/password-reset/finish', async (req, res) => {
  const { token, next, as } = schemas.parse(schemas.resetPassword, req.body);
  await limit('link', req.ip, 60, 15 * MINUTE);
  const passwordHash = await hashPassword(next);
  const kind = as === 'admin' ? 'admin' : 'reset';
  const who = await readToken(kind, token);
  const saved = as === 'admin' ? await Admin.updateOne(who, { $set: { passwordHash } })
    : await User.updateOne(who, { $set: { passwordHash, emailVerifiedAt: new Date() } }); // opening the link also proves the address
  if (!saved.matchedCount) throw expired();
  await Promise.all([Session.deleteMany({ userId: who._id }), EmailToken.deleteMany({ userId: who._id, kind })]);
  res.json(true);
});

auth.post('/confirm-email', async (req, res) => {
  const { token } = schemas.parse(schemas.confirmEmail, req.body);
  await limit('link', req.ip, 60, 15 * MINUTE);
  const saved = await User.updateOne(await readToken('confirm', token), { $set: { emailVerifiedAt: new Date() } });
  if (!saved.matchedCount) throw expired();
  res.json(true);
});

auth.post('/confirm-email/send', requireUser, async (req, res) => {
  requireMail();
  if (!needsConfirmation(req.user)) return res.json(true);
  await limitMail(req.user.emailKey, req.ip);
  await sendLink('confirm', req.user);
  res.json(true);
});
