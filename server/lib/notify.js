/** In-app notifications, respecting each student's notification settings. */
import { Activity, Notification, User } from '../models.js';
import { matchScore } from './present.js';

const SETTING = { application: 'notifyApplications', accepted: 'notifyApplications', rejected: 'notifyApplications', invitation: 'notifyInvites', match: 'notifyProjects', message: 'notifyMessages' };

export async function notify(userId, n) {
  const key = SETTING[n.type];
  if (key && !(await User.exists({ _id: userId, ['settings.' + key]: true }))) return;
  await Notification.create({ userId, ...n });
}

const MATCH_AT_LEAST = 60, MATCH_LIMIT = 200;

/** Tell students whose skills fit a newly published project. */
export async function notifyMatches(project) {
  const users = await User.find({
    'settings.notifyProjects': true, bannedAt: null, passwordHash: { $ne: null }, 'skills.0': { $exists: true },
    _id: { $nin: project.teamMembers.map((m) => m.studentId) }
  }, 'skills').sort({ lastActive: -1 }).limit(5000).lean();
  const fits = users.filter((u) => matchScore(project, u) >= MATCH_AT_LEAST).slice(0, MATCH_LIMIT);
  if (!fits.length) return;
  await Notification.insertMany(fits.map((u) => ({
    userId: u._id, type: 'match', title: 'A new project matches your skills', projectId: project._id,
    description: project.title + ' needs ' + project.requiredSkills.slice(0, 3).join(', ') + '.', link: 'project.html?id=' + project._id
  })));
}

export function logActivity(projectId, actorId, text) { return Activity.create({ projectId, actorId, text }); }
