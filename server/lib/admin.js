/**
 * Who runs the site. Admins have their own accounts, apart from the students:
 * a name, an email and a password, nothing else. Only addresses listed in
 * ADMIN_EMAILS get one, and the password is chosen through a link sent to
 * that address, so nobody can become an admin from inside the site. Removing
 * an address takes effect on the next request.
 */
import { config } from '../config.js';
import { Admin, AdminLog } from '../models.js';
import { forbidden, unauthorized } from './errors.js';

export const isAdmin = (a) => !!a && !!a.passwordHash && config.adminEmails.includes(a.emailKey);

/** req.user for an admin. The empty lists let the public pages treat them like any visitor. */
export async function findActingAdmin(id) {
  const a = await Admin.findById(id).lean();
  return isAdmin(a) ? { ...a, adminSession: true, skills: [], bookmarks: [] } : null;
}

/** Is this visitor an admin? For req.user. */
export const actingAdmin = (u) => !!u && u.adminSession === true;

export function requireAdmin(req, res, next) {
  next(!req.user ? unauthorized() : actingAdmin(req.user) ? undefined : forbidden('Log in as an admin to do this.'));
}

/** Keeps a record of what each admin did. Names are copied, because the student or project may be gone later. */
export function logAdmin(req, action, targetType, target, reason = '') {
  return AdminLog.create({ adminId: req.user._id, adminName: req.user.name, action, targetType, targetId: target._id, targetName: target.name || target.title || 'Untitled project', reason });
}
