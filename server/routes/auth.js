import { Router } from 'express';
import { Admin, EmailToken, Notification, Session, User } from '../models.js';
import { actingAdmin, isAdmin, logDecision } from '../lib/admin.js';
import { ApiError, badRequest, conflict, forbidden, isDuplicateKey, unauthorized } from '../lib/errors.js';
import { hashPassword, verifyPassword } from '../lib/passwords.js';
import { expired, limitMail, mailReady, needsConfirmation, readToken, requireMail, sendApproval, sendCode, sendLink, sendRejection, useCode, waitingTicket } from '../lib/mail.js';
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
    const right = await verifyPassword(password, admin && admin.passwordHash);
    if (right && admin.status === 'pending') throw forbidden('Your admin account is waiting for approval. We’ll email you as soon as the CampusConnect team decides.'); // only shown to someone who knows the password
    if (!right || !isAdmin(admin)) {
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
/** A new admin chooses their password here. Nothing is saved, and nobody is asked, until they enter the code we email. The answer is the same for every address. */
auth.post('/admin-signup', async (req, res) => {
  requireMail();
  const { name, email, password } = schemas.parse(schemas.adminSignup, req.body);
  await limitMail(email.toLowerCase(), req.ip);
  res.json({ ticket: await sendCode({ name, email, passwordHash: await hashPassword(password) }) });
});

/** The right code proves the address is theirs, so from here on the answer may say what we know about it. */
auth.post('/admin-signup/code', async (req, res) => {
  const { ticket, code } = schemas.parse(schemas.adminCode, req.body);
  await limit('link', req.ip, 60, 15 * MINUTE);
  const { name, email, emailKey, passwordHash } = await useCode(ticket, code);
  await Admin.updateOne({ emailKey }, { $setOnInsert: { email, name, passwordHash } }, { upsert: true, setDefaultsOnInsert: true }).catch((err) => { if (!isDuplicateKey(err)) throw err; });
  await Admin.updateOne({ emailKey, status: 'pending' }, { $set: { name, passwordHash } }); // asking again corrects a typo
  // approved earlier, but never had a password: this is the one
  const first = await Admin.updateOne({ emailKey, status: 'approved', passwordHash: null }, { $set: { passwordHash } });
  const admin = await Admin.findOne({ emailKey }).lean();
  if (!admin) throw badRequest('This didn’t work. Sign up again.');
  if (admin.status === 'rejected') return res.json({ status: 'rejected' });
  if (admin.status === 'approved') return res.json({ status: first.modifiedCount ? 'done' : 'exists' });
  await limit('admin-request', 'day', 30, 24 * 60 * MINUTE, 'There are too many admin requests today. Try again tomorrow.'); // keeps strangers from flooding the inbox
  await sendLink('admin-review', admin);
  res.json({ status: 'pending', ticket: await waitingTicket(admin) });
});

/** An admin forgot their password, or was approved before passwords were chosen at sign-up. */
auth.post('/admin-access', async (req, res) => {
  requireMail();
  const { email } = schemas.parse(schemas.emailOnly, req.body);
  const emailKey = email.toLowerCase();
  await limitMail(emailKey, req.ip);
  const admin = await Admin.findOne({ emailKey }).lean();
  if (admin && admin.status === 'approved') await sendLink(admin.passwordHash ? 'admin-reset' : 'admin', admin);
  res.json(true); // the same answer when there is no such account
});

/** The sign-up page asks this while it waits: pending, done (approved: they can log in), rejected, or approved for someone who has no password yet. */
auth.post('/admin-access/status', async (req, res) => {
  const { ticket } = schemas.parse(schemas.adminTicket, req.body);
  await limit('admin-wait', req.ip, 600, 15 * MINUTE);
  const who = await readToken('admin-wait', ticket).catch((err) => { if (!(err instanceof ApiError)) throw err; });
  const admin = who && await Admin.findOne(who).lean();
  res.json({ status: !admin ? 'pending' : admin.status === 'approved' && admin.passwordHash ? 'done' : admin.status });
});

/** The two links in the email to the site's inbox open a page that calls these. Opening it changes nothing. */
const underReview = async (token) => {
  const admin = await Admin.findOne(await readToken('admin-review', token)).lean();
  if (!admin) throw expired();
  return admin;
};
const requestView = (a) => ({ name: a.name, email: a.email, status: a.status, createdAt: a.createdAt });

auth.post('/admin-request', async (req, res) => {
  const { token } = schemas.parse(schemas.adminRequest, req.body);
  await limit('link', req.ip, 60, 15 * MINUTE);
  res.json(requestView(await underReview(token)));
});

auth.post('/admin-request/decide', async (req, res) => {
  const { token, approve } = schemas.parse(schemas.adminDecision, req.body);
  await limit('link', req.ip, 60, 15 * MINUTE);
  const before = await underReview(token), status = approve ? 'approved' : 'rejected';
  const admin = await Admin.findByIdAndUpdate(before._id, { $set: approve ? { status } : { status, passwordHash: null } }, { returnDocument: 'after' }).lean();
  if (!approve) await Promise.all([Session.deleteMany({ userId: admin._id }), EmailToken.deleteMany({ userId: admin._id, kind: 'admin' })]);
  if (before.status !== status) await logDecision(approve ? 'approve-admin' : before.status === 'approved' ? 'remove-admin' : 'reject-admin', admin);
  if (approve && !admin.passwordHash) await sendLink('admin', admin); // approving again sends a new link, for when the first email failed
  if (approve && admin.passwordHash && before.status !== 'approved') await sendApproval(admin).catch((err) => { if (!(err instanceof ApiError)) throw err; });
  if (before.status === 'pending' && !approve) await sendRejection(admin).catch((err) => { if (!(err instanceof ApiError)) throw err; });
  res.json(requestView(admin));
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
  const saved = as === 'admin' ? await Admin.updateOne({ ...who, status: 'approved' }, { $set: { passwordHash } })
    : await User.updateOne(who, { $set: { passwordHash, emailVerifiedAt: new Date() } }); // opening the link also proves the address
  if (!saved.matchedCount) throw expired();
  await Promise.all([Session.deleteMany({ userId: who._id }), EmailToken.deleteMany({ userId: who._id, kind })]);
  if (as === 'admin') { // straight to the dashboard, without typing the new password again
    await endSession(req, res);
    await startSession(req, res, who._id, true, true);
  }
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
