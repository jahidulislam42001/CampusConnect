/**
 * Who runs the site. Admins are ordinary student accounts whose confirmed
 * email is listed in ADMIN_EMAILS, so nobody can become one from inside the
 * site, and removing an address takes effect on the next request.
 * They choose "As admin" when they log in; the same account logged in as a
 * student has no admin rights.
 */
import { config } from '../config.js';
import { AdminLog } from '../models.js';
import { forbidden, unauthorized } from './errors.js';

/** The address must be confirmed: otherwise anyone could sign up with an admin's email first. */
export const isAdmin = (u) => !!u && !!u.emailVerifiedAt && !u.bannedAt && config.adminEmails.includes(u.emailKey);

/** Is this visitor logged in as an admin right now? For req.user, which loadUser marks. */
export const actingAdmin = (u) => isAdmin(u) && u.adminSession === true;

export function requireAdmin(req, res, next) {
  next(!req.user ? unauthorized() : actingAdmin(req.user) ? undefined : forbidden('Log in as an admin to do this.'));
}

/** Keeps a record of what each admin did. Names are copied, because the student or project may be gone later. */
export function logAdmin(req, action, targetType, target, reason = '') {
  return AdminLog.create({ adminId: req.user._id, adminName: req.user.name, action, targetType, targetId: target._id, targetName: target.name || target.title || 'Untitled project', reason });
}
