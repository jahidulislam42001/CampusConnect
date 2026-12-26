/** Turns database records into what the pages receive, leaving out whatever the viewer may not see. */
import { Application, Project, User } from '../models.js';
import { actingAdmin } from './admin.js';
import { needsConfirmation } from './mail.js';
import { sampleGender } from '../reference.js';

const norm = (s) => String(s || '').toLowerCase().trim();
const SUMMARY_FIELDS = 'name department university academicYear avatar gender availability lastActive isSample passwordHash';

/** Only sent when the drawn avatar needs it: not for people with a photo, or who prefer not to say. */
function avatarGender(u) {
  if (u.avatar) return null;
  const g = u.gender || (u.isSample ? sampleGender(u._id) : null);
  return g === 'Male' || g === 'Female' ? g : null;
}

/** The few fields shown next to a name anywhere on the site, even for private profiles. */
export function summary(u) {
  return u && {
    id: u._id, name: u.name, department: u.department, university: u.university, academicYear: u.academicYear,
    avatar: u.avatar, gender: avatarGender(u), availability: u.availability, lastActive: u.lastActive, sample: isUnattended(u),
    unclaimed: isUnclaimed(u)
  };
}
/** A sample account nobody can log in to, so nobody would read a message or invitation. */
export const isUnattended = (u) => u.isSample && !u.passwordHash;
/** A real student's ready-made profile that they haven't chosen a password for, so they can't read anything yet either. */
export const isUnclaimed = (u) => !u.isSample && !u.passwordHash;

/** Why this viewer can't open the profile: 'private', 'students' (log in first) or null. */
export function hiddenReason(u, viewer) {
  const v = u.settings.profileVisibility;
  if (v === 'public' || (viewer && viewer._id === u._id)) return null;
  if (v === 'students') return viewer ? null : 'students';
  return 'private';
}

/** Completed projects on the site, per student. */
async function completedCounts(ids) {
  const rows = await Project.aggregate([
    { $match: { status: 'completed', bannedAt: null, 'teamMembers.studentId': { $in: ids } } },
    { $unwind: '$teamMembers' }, { $match: { 'teamMembers.studentId': { $in: ids } } },
    { $group: { _id: '$teamMembers.studentId', n: { $sum: 1 } } }
  ]);
  return new Map(rows.map((r) => [r._id, r.n]));
}

/** Full profiles. Email addresses are only ever sent to their owner, and student IDs only to people who are logged in. */
export async function students(users, viewer) {
  const counts = await completedCounts(users.map((u) => u._id));
  return users.map((u) => {
    const mine = !!viewer && viewer._id === u._id;
    const portfolioHidden = !mine && u.settings.portfolioVisibility === 'private';
    const completedProjects = u.completedProjects + (counts.get(u._id) || 0);
    return {
      ...summary(u), ...(viewer ? { studentId: u.studentId } : {}), bio: u.bio, about: u.about, skills: u.skills, interests: u.interests, links: u.links,
      portfolio: portfolioHidden ? [] : u.portfolio, portfolioHidden,
      experience: u.experience, achievements: u.achievements, collaborations: u.collaborations,
      completedProjects,
      // sample records carry their own score; for everyone else it grows with the profile
      experienceScore: u.experienceScore || completedProjects * 2 + u.experience.length * 2 + u.achievements.length + u.portfolio.length,
      ...(mine ? { gender: u.gender || null, email: u.email, emailUnconfirmed: needsConfirmation(u) } : {})
    };
  });
}
export async function student(u, viewer) { return (await students([u], viewer))[0]; }

/** An admin's own account and profile. The empty skills let the public pages treat them like any visitor. */
export const admin = (a) => ({ id: a._id, name: a.name, email: a.email, admin: true, skills: [],
  avatar: a.avatar || null, jobTitle: a.jobTitle || '', phone: a.phone || '', university: a.university || '', department: a.department || '', bio: a.bio || '', about: a.about || '', links: a.links || {} });

/** Share of a project's required skills the student has, 0–100. */
export function matchScore(project, user) {
  if (!user || !project.requiredSkills.length) return 0;
  const mine = user.skills.map(norm);
  return Math.round(project.requiredSkills.filter((s) => mine.includes(norm(s))).length / project.requiredSkills.length * 100);
}

export function applicationView(a) {
  const { _id, current, ...rest } = a;
  return { id: _id, ...rest };
}

export async function projects(list, viewer) {
  if (!list.length) return [];
  const ids = list.map((p) => p._id);
  const people = [...new Set(list.flatMap((p) => [p.ownerId, ...p.teamMembers.map((m) => m.studentId)]))];
  const [users, counts, mine] = await Promise.all([
    User.find({ _id: { $in: people } }, SUMMARY_FIELDS).lean(),
    Application.aggregate([{ $match: { projectId: { $in: ids }, status: { $ne: 'withdrawn' } } }, { $group: { _id: '$projectId', n: { $sum: 1 } } }]),
    viewer ? Application.find({ projectId: { $in: ids }, applicantId: viewer._id, current: true }).lean() : []
  ]);
  const byId = new Map(users.map((u) => [u._id, summary(u)]));
  const applicants = new Map(counts.map((c) => [c._id, c.n]));
  const applied = new Map(mine.map((a) => [a.projectId, a]));
  return list.map((p) => {
    const { _id, isSample, publishedAt, milestones, bannedAt, banReason, ownerBanned, ...rest } = p;
    const member = !!viewer && p.teamMembers.some((m) => m.studentId === viewer._id);
    const filled = p.teamMembers.filter((m) => !m.isLeader).length;
    const seats = p.requiredRoles.reduce((n, r) => n + r.count, 0);
    const application = applied.get(_id);
    return {
      id: _id, ...rest, sample: isSample,
      banned: bannedAt ? { at: bannedAt, reason: viewer && (viewer._id === p.ownerId || actingAdmin(viewer)) ? banReason : '' } : null,
      milestones: member ? milestones : [],
      teamMembers: p.teamMembers.map((m) => ({ ...m, student: byId.get(m.studentId) || null })),
      owner: byId.get(p.ownerId) || null,
      applicants: applicants.get(_id) || 0, seatsTotal: Math.max(seats, filled), seatsFilled: filled,
      match: viewer ? matchScore(p, viewer) : null,
      bookmarked: !!viewer && viewer.bookmarks.includes(_id),
      myApplication: application ? applicationView(application) : null
    };
  });
}
export async function project(p, viewer) { return (await projects([p], viewer))[0]; }

export function notificationView({ _id, userId, projectId, fromId, ...rest }) { return { id: _id, ...rest }; }
export function messageView({ _id, pair, readAt, ...rest }) { return { id: _id, ...rest }; }
