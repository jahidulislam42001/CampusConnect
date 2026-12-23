/**
 * Who runs the site. Admins have their own accounts, apart from the students:
 * a name, an email and a password, nothing else. Anyone may ask for one, but
 * the request goes to the site's own inbox, and only someone who can read that
 * inbox can approve it (routes/auth.js). The password is chosen through a link
 * sent to the new admin's address. Access can be taken away with the same
 * link that approved it, and ends with the next request.
 */
import { Admin, AdminLog } from '../models.js';
import { forbidden, unauthorized } from './errors.js';

export const isAdmin = (a) => !!a && !!a.passwordHash && a.status === 'approved';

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

/** Decisions made from the site's inbox, where nobody is logged in. */
export function logDecision(action, target) {
  return AdminLog.create({ adminId: '', adminName: 'CampusConnect inbox', action, targetType: 'admin', targetId: target._id, targetName: target.name, reason: '' });
}

/** Keeps a record of what each admin did. Names are copied, because the student or project may be gone later. */
export function logAdmin(req, action, targetType, target, reason = '') {
  return AdminLog.create({ adminId: req.user._id, adminName: req.user.name, action, targetType, targetId: target._id, targetName: target.name || target.title || 'Untitled project', reason });
}
