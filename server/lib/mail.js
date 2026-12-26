/**
 * Emails, most with a link: confirm an address, choose a password, decide
 * about a new admin. Sent over SMTP (Gmail unless SMTP_HOST says otherwise).
 * Nothing a visitor typed goes into an email to someone else, so sign-up can't
 * be used to send spam. Only the site's own inbox sees who asks to be an admin.
 */
import { createHash, randomBytes, randomInt } from 'node:crypto';
import nodemailer from 'nodemailer';
import { config } from '../config.js';
import { EmailToken } from '../models.js';
import { ApiError, badRequest, forbidden } from './errors.js';
import { limit } from './rateLimit.js';

const MINUTE = 60000, HOUR = 60 * MINUTE, DAY = 24 * HOUR;
const DAILY_LIMIT = 400; // Gmail stops an account at 500 a day
const sha = (token) => createHash('sha256').update(token).digest('hex');

const KINDS = {
  confirm: {
    life: DAY, page: 'confirm-email.html', subject: 'Confirm your email for CampusConnect', title: 'Confirm your email', buttons: [['Confirm my email', '']],
    intro: 'Someone, hopefully you, used this address on CampusConnect. Confirm it to post projects, apply and message other students.',
    outro: 'The link works for 24 hours. If this wasn’t you, ignore this email.'
  },
  reset: {
    life: 30 * MINUTE, page: 'reset-password.html', subject: 'Reset your CampusConnect password', title: 'Reset your password', buttons: [['Choose a new password', '']],
    intro: 'Someone, hopefully you, asked to reset the password of your CampusConnect account.',
    outro: 'The link works once, for 30 minutes. If this wasn’t you, ignore this email and your password stays the same.'
  },
  admin: {
    life: DAY, page: 'reset-password.html', subject: 'You’re approved as a CampusConnect admin', title: 'You’re approved!', buttons: [['Choose my password', '?as=admin']],
    intro: 'Good news: the CampusConnect team approved your admin account. One step is left: choose your password. You don’t have one yet, so do this first.',
    outro: 'The link works once, for 24 hours. After that, use “Forgot password?” on the admin log-in page. If you didn’t ask for this, ignore this email.'
  },
  'admin-reset': {
    token: 'admin', life: DAY, page: 'reset-password.html', subject: 'Choose a new CampusConnect admin password', title: 'Choose a new password', buttons: [['Choose a new password', '?as=admin']],
    intro: 'Someone, hopefully you, asked for a new password for your CampusConnect admin account.',
    outro: 'The link works once, for 24 hours. If this wasn’t you, ignore this email and your password stays the same.'
  },
  'admin-review': {
    life: 3650 * DAY, page: 'admin-request.html', subject: 'Approve or reject a new CampusConnect admin', title: 'Someone wants to be an admin', buttons: [['Approve', '?do=approve'], ['Reject', '?do=reject']],
    intro: 'This person asked for an admin account and confirmed their email address. Admins can ban and delete students and projects, so only approve someone you know.',
    outro: 'You’ll be asked to confirm before anything changes. Keep this email: the same links take the access away again later. Don’t forward it, because anyone with these links can decide.'
  }
};

export const mailReady = () => !!(config.smtp.user && config.smtp.password && config.siteUrl);

export function requireMail() {
  if (!mailReady() && config.isPreview) throw new ApiError(501, 'email_not_set_up', 'This is a preview of CampusConnect, and it can’t send emails. This works on the live site.');
  if (!mailReady()) throw new ApiError(501, 'email_not_set_up', 'Emails aren’t set up yet. Ask the CampusConnect team for help with your account.');
}

/** Without an email service nobody could confirm, so nobody has to. */
export const needsConfirmation = (user) => mailReady() && !user.emailVerifiedAt;
export const CONFIRM_FIRST = 'Confirm your email first. Open the link we sent you, or send a new one from the bar at the top of the page.';
export function requireConfirmed(req, res, next) {
  next(needsConfirmation(req.user) ? forbidden(CONFIRM_FIRST) : undefined);
}

/** Counted before looking up the account, so the answer doesn't show who has one. */
export async function limitMail(emailKey, ip) {
  const wait = 'We’ve already sent several emails. Check your spam folder, or try again in an hour.';
  await limit('mail-to', emailKey, 5, HOUR, wait);
  await limit('mail-ip', ip, 60, HOUR, wait);
}

const esc = (s) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const APPROVED = { subject: 'You’re approved as a CampusConnect admin', title: 'You’re approved!', buttons: [['Log in as admin', '']], intro: 'Good news: the CampusConnect team approved your admin account. Log in with your email and the password you chose when you signed up.', outro: 'Forgot the password? Use “Forgot password?” on the log-in page.' };
const codeEmail = (code) => ({ subject: code + ' is your CampusConnect code', title: 'Your code is ' + code, buttons: [], intro: 'Enter it on the CampusConnect sign-up page to confirm your email address for your admin account.', outro: 'The code works for 30 minutes. If you didn’t ask for this, ignore this email and don’t share the code with anyone.' });
const REJECTED = { subject: 'Your CampusConnect admin request', title: 'Your request wasn’t approved', buttons: [], intro: 'The CampusConnect team didn’t approve your request for an admin account.', outro: 'You can still use CampusConnect as a student. If you didn’t ask for this, ignore this email.' };

/** `facts`: lines about the person, shown under the introduction. */
function html(k, link, facts) {
  return '<!DOCTYPE html><html lang="en"><body style="margin:0;padding:32px 16px;background:#f3f7f5;font-family:Inter,Arial,sans-serif;color:#0f2a28">' +
    '<div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px">' +
    '<p style="margin:0 0 24px;font-weight:700">CampusConnect</p><h1 style="margin:0 0 12px;font-size:24px">' + k.title + '</h1>' +
    '<p style="margin:0 0 24px;line-height:1.6">' + k.intro + '</p>' +
    (facts.length ? '<p style="margin:0 0 24px;padding:16px;background:#f3f7f5;border-radius:12px;line-height:1.6">' + facts.map(esc).join('<br>') + '</p>' : '') +
    '<p style="margin:0 0 24px">' + k.buttons.map(([label, query], i) => '<a href="' + link(query) + '" style="display:inline-block;margin:0 8px 8px 0;border:1px solid #1c4543;' + (i ? 'color:#1c4543' : 'background:#1c4543;color:#ffffff') + ';text-decoration:none;font-weight:600;padding:14px 24px;border-radius:12px">' + label + '</a>').join('') + '</p>' +
    '<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#4a6361">' + k.outro + '</p>' +
    (k.buttons.length ? '<p style="margin:0;font-size:12px;line-height:1.6;color:#4a6361;word-break:break-all">Button not working? Open ' + link(k.buttons[0][1]) + '</p>' : '') + '</div></body></html>';
}

async function issueToken(kind, user, life) {
  const token = randomBytes(32).toString('base64url');
  await EmailToken.create({ _id: sha(token), kind, userId: user._id, emailKey: user.emailKey, expiresAt: new Date(Date.now() + life) });
  return token;
}
/** Lets the browser that asked for an admin account see the decision. `user` is null when there is none to wait for; the ticket looks the same. */
export const waitingTicket = (user) => (user ? issueToken('admin-wait', user, 30 * DAY) : randomBytes(32).toString('base64url'));

/** Emails `user` a link of this kind. Call limitMail first. An admin-review link is about `user` but goes to the site's inbox. */
export async function sendLink(kind, user) {
  const k = KINDS[kind], review = kind === 'admin-review';
  await limit('mail-all', 'day', DAILY_LIMIT, DAY, 'CampusConnect has sent all the emails it can today. Try again tomorrow.');
  const token = await issueToken(k.token || kind, user, k.life);
  const link = (query) => config.siteUrl + '/' + k.page + query + '#' + token; // after the #, so it never reaches a server log
  await deliver(kind, review ? config.adminInbox : user.email, k, link, review ? ['Name: ' + user.name, 'Email: ' + user.email] : []);
}

/* A new admin chooses their password while signing up. The code proves the address is theirs before anyone is asked to approve it. */
const codeHash = (ticket, code) => sha(ticket + ':' + code);
/** Emails a code and answers with the ticket that goes with it. Call limitMail first. */
export async function sendCode(signup) {
  const ticket = randomBytes(32).toString('base64url'), code = String(randomInt(1000000)).padStart(6, '0'), emailKey = signup.email.toLowerCase();
  await limit('mail-all', 'day', DAILY_LIMIT, DAY, 'CampusConnect has sent all the emails it can today. Try again tomorrow.');
  await EmailToken.create({ _id: sha(ticket), kind: 'admin-code', emailKey, expiresAt: new Date(Date.now() + 30 * MINUTE), tries: 0, signup: { ...signup, code: codeHash(ticket, code) } });
  await deliver('admin-code', signup.email, codeEmail(code));
  return ticket;
}
/** The details they signed up with, once. Five wrong codes end it. */
export async function useCode(ticket, code) {
  const filter = { _id: sha(ticket), kind: 'admin-code', expiresAt: { $gt: new Date() } };
  const row = await EmailToken.findOneAndUpdate({ ...filter, tries: { $lt: 5 } }, { $inc: { tries: 1 } }, { returnDocument: 'after' }).lean();
  if (!row) throw badRequest('This code has expired or was tried too often. Send a new one.');
  if (row.signup.code !== codeHash(ticket, code)) throw badRequest('That code isn’t right. Check the newest email from CampusConnect.');
  if (!(await EmailToken.findOneAndDelete(filter).lean())) throw badRequest('This code was already used.');
  const { code: used, ...signup } = row.signup;
  return { ...signup, emailKey: row.emailKey };
}

/** Tells a new admin who already chose a password that they can log in. */
export const sendApproval = (user) => deliver('approved', user.email, APPROVED, () => config.siteUrl + '/login.html?as=admin');
export const sendRejection = (user) => deliver('rejected', user.email, REJECTED);

async function deliver(kind, to, k, link, facts = []) {
  const { host, port, user: account, password, from } = config.smtp;
  const local = host === 'localhost';
  try {
    await nodemailer.createTransport({
      host, port, secure: port === 465, requireTLS: !local, ignoreTLS: local, auth: { user: account, pass: password },
      connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000
    }).sendMail({ from: { name: 'CampusConnect', address: from }, to: { name: '', address: to }, subject: k.subject, text: [k.title, k.intro, ...facts, ...k.buttons.map(([label, query]) => label + ': ' + link(query)), k.outro].join('\n\n'), html: html(k, link, facts) });
  } catch (err) {
    console.error('[mail]', kind, err.code || '', err.responseCode || '');
    throw new ApiError(502, 'email_failed', 'We couldn’t send the email. Try again in a few minutes.');
  }
}

const EXPIRED = 'This link has expired or was already used. Ask for a new one.';
/** Finds who a link belongs to. Password links are used up by this; the others may be opened again. */
export async function readToken(kind, token) {
  const filter = { _id: sha(token), kind, expiresAt: { $gt: new Date() } };
  const row = await (['reset', 'admin'].includes(kind) ? EmailToken.findOneAndDelete(filter) : EmailToken.findOne(filter)).lean();
  if (!row) throw badRequest(EXPIRED);
  return { _id: row.userId, emailKey: row.emailKey }; // matches nobody once the address has changed
}
export const expired = () => badRequest(EXPIRED);
