import { Router } from 'express';
import { User, Notification } from '../models.js';
import { ApiError, badRequest, conflict, isDuplicateKey, unauthorized } from '../lib/errors.js';
import { hashPassword, verifyPassword } from '../lib/passwords.js';
import { limit } from '../lib/rateLimit.js';
import { endOtherSessions, endSession, requireUser, startSession } from '../lib/sessions.js';
import * as schemas from '../lib/schemas.js';
import * as present from '../lib/present.js';

const MINUTE = 60000;
export const auth = Router();

/** Turns a unique-index error into the message for the field that clashed. */
export function accountConflict(err, university) {
  if (!isDuplicateKey(err)) return err;
  return conflict(err.keyPattern && err.keyPattern.emailKey ? 'An account with this email already exists.' : 'This student ID is already registered at ' + university + '.');
}

auth.post('/register', async (req, res) => {
  const { password, ...data } = schemas.parse(schemas.register, req.body);
  await limit('register', req.ip, 40, 60 * MINUTE); // generous: a whole campus can share one address
  const passwordHash = await hashPassword(password);
  const user = await User.create({ ...data, emailKey: data.email.toLowerCase(), studentIdKey: data.studentId.toLowerCase(), passwordHash })
    .catch((err) => { throw accountConflict(err, data.university); });
  await Notification.create({ userId: user._id, type: 'profile', title: 'Welcome to CampusConnect', description: 'Add your skills so the right projects can find you.', link: 'profile.html?edit=1' });
  await endSession(req, res);
  await startSession(req, res, user._id, true);
  const me = user.toObject();
  res.status(201).json(await present.student(me, me));
});

auth.post('/login', async (req, res) => {
  const { email, password, remember } = schemas.parse(schemas.login, req.body);
  const emailKey = email.trim().toLowerCase();
  const wait = 'Too many log-in attempts. Wait 15 minutes and try again.';
  await limit('login-ip', req.ip, 200, 15 * MINUTE, wait);
  await limit('login', req.ip + ':' + emailKey, 10, 15 * MINUTE, wait);
  const user = await User.findOne({ emailKey }).lean();
  if (!(await verifyPassword(password, user && user.passwordHash))) {
    throw new ApiError(400, 'wrong_login', 'That email and password don’t match an account. Check both and try again.');
  }
  await endSession(req, res);
  await startSession(req, res, user._id, remember);
  res.json(await present.student(user, user));
});

auth.post('/logout', async (req, res) => { await endSession(req, res); res.json(true); });

auth.post('/password', requireUser, async (req, res) => {
  const { current, next } = schemas.parse(schemas.changePassword, req.body);
  await limit('password', req.user._id, 10, 15 * MINUTE);
  if (!(await verifyPassword(current, req.user.passwordHash))) throw badRequest('Your current password is incorrect.');
  const changed = await User.updateOne({ _id: req.user._id, passwordHash: req.user.passwordHash }, { $set: { passwordHash: await hashPassword(next) } });
  if (!changed.modifiedCount) throw unauthorized();
  await endOtherSessions(req, req.user._id);
  res.json(true);
});

// Needs an email service, which the project doesn't have yet. Say so rather than pretend a link was sent.
auth.post('/password-reset', () => {
  throw new ApiError(501, 'email_not_set_up', 'Password reset emails aren’t set up yet. Ask the CampusConnect team to set a new password for you.');
});
