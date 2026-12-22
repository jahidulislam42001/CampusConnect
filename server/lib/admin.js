/**
 * Who runs the site. Admins are ordinary student accounts whose confirmed
 * email is listed in ADMIN_EMAILS, so nobody can become one from inside the
 * site, and removing an address takes effect on the next request.
 */
import { config } from '../config.js';
import { AdminLog } from '../models.js';
import { forbidden, unauthorized } from './errors.js';

/** The address must be confirmed: otherwise anyone could sign up with an admin's email first. */
export const isAdmin = (u) => !!u && !!u.emailVerifiedAt && !u.bannedAt && config.adminEmails.includes(u.emailKey);

export function requireAdmin(req, res, next) {
  next(!req.user ? unauthorized() : isAdmin(req.user) ? undefined : forbidden('Only admins can do this.'));
}

/** Keeps a record of what each admin did. Names are copied, because the student or project may be gone later. */
export function logAdmin(req, action, targetType, target, reason = '') {
  return AdminLog.create({ adminId: req.user._id, adminName: req.user.name, action, targetType, targetId: target._id, targetName: target.name || target.title || 'Untitled project', reason });
}
