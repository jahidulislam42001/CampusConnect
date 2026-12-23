/**
 * Emails with a one-time link: confirm an address, choose a password.
 * Sent over SMTP (Gmail unless SMTP_HOST says otherwise). Nothing a visitor
 * typed goes into an email, so sign-up can't be used to send spam.
 */
import { createHash, randomBytes } from 'node:crypto';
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
    life: DAY, page: 'confirm-email.html', subject: 'Confirm your email for CampusConnect', title: 'Confirm your email', button: 'Confirm my email',
    intro: 'Someone, hopefully you, used this address on CampusConnect. Confirm it to post projects, apply and message other students.',
    outro: 'The link works for 24 hours. If this wasn’t you, ignore this email.'
  },
  reset: {
    life: 30 * MINUTE, page: 'reset-password.html', subject: 'Reset your CampusConnect password', title: 'Reset your password', button: 'Choose a new password',
    intro: 'Someone, hopefully you, asked to reset the password of your CampusConnect account.',
    outro: 'The link works once, for 30 minutes. If this wasn’t you, ignore this email and your password stays the same.'
  },
  admin: {
    life: HOUR, page: 'reset-password.html?as=admin', subject: 'Your CampusConnect admin account', title: 'Your admin account', button: 'Choose my password',
    intro: 'Someone, hopefully you, asked for access to the CampusConnect admin dashboard with this address. Choose a password to finish.',
    outro: 'The link works once, for one hour. If this wasn’t you, ignore this email and nothing changes.'
  }
};

export const mailReady = () => !!(config.smtp.user && config.smtp.password && config.siteUrl);

export function requireMail() {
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

function html(k, link) {
  return '<!DOCTYPE html><html lang="en"><body style="margin:0;padding:32px 16px;background:#f3f7f5;font-family:Inter,Arial,sans-serif;color:#0f2a28">' +
    '<div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px">' +
    '<p style="margin:0 0 24px;font-weight:700">CampusConnect</p><h1 style="margin:0 0 12px;font-size:24px">' + k.title + '</h1>' +
    '<p style="margin:0 0 24px;line-height:1.6">' + k.intro + '</p>' +
    '<p style="margin:0 0 24px"><a href="' + link + '" style="display:inline-block;background:#1c4543;color:#ffffff;text-decoration:none;font-weight:600;padding:14px 24px;border-radius:12px">' + k.button + '</a></p>' +
    '<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#4a6361">' + k.outro + '</p>' +
    '<p style="margin:0;font-size:12px;line-height:1.6;color:#4a6361;word-break:break-all">Button not working? Open ' + link + '</p></div></body></html>';
}

/** Emails `user` a link of this kind. Call limitMail first. */
export async function sendLink(kind, user) {
  const k = KINDS[kind];
  await limit('mail-all', 'day', DAILY_LIMIT, DAY, 'CampusConnect has sent all the emails it can today. Try again tomorrow.');
  const token = randomBytes(32).toString('base64url');
  await EmailToken.create({ _id: sha(token), kind, userId: user._id, emailKey: user.emailKey, expiresAt: new Date(Date.now() + k.life) });
  const link = config.siteUrl + '/' + k.page + '#' + token; // after the #, so it never reaches a server log
  const { host, port, user: account, password, from } = config.smtp;
  const local = host === 'localhost';
  try {
    await nodemailer.createTransport({
      host, port, secure: port === 465, requireTLS: !local, ignoreTLS: local, auth: { user: account, pass: password },
      connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000
    }).sendMail({ from: { name: 'CampusConnect', address: from }, to: { name: '', address: user.email }, subject: k.subject, text: [k.title, k.intro, link, k.outro].join('\n\n'), html: html(k, link) });
  } catch (err) {
    console.error('[mail]', kind, err.code || '', err.responseCode || '');
    throw new ApiError(502, 'email_failed', 'We couldn’t send the email. Try again in a few minutes.');
  }
}

const EXPIRED = 'This link has expired or was already used. Ask for a new one.';
/** Finds who a link belongs to. Password links are used up by this; a confirmation link may be opened twice. */
export async function readToken(kind, token) {
  const filter = { _id: sha(token), kind, expiresAt: { $gt: new Date() } };
  const row = await (kind === 'confirm' ? EmailToken.findOne(filter) : EmailToken.findOneAndDelete(filter)).lean();
  if (!row) throw badRequest(EXPIRED);
  return { _id: row.userId, emailKey: row.emailKey }; // matches nobody once the address has changed
}
export const expired = () => badRequest(EXPIRED);
