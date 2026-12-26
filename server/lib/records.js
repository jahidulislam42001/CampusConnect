/**
 * The admin's view of the database: every kind of record, what is shown of it, and what goes with it when it is deleted.
 *
 * `fields` lists what an admin may see. Anything new in models.js stays out until it is added here. Never add
 * password hashes, or the _id of a sign-in or an emailed link. What students wrote in private is left out too:
 * messages, the preview of a message in a notification, and drafts.
 * Not listed at all: rate limits (they hold IP addresses) and the setup record.
 */
import { createHash } from 'node:crypto';
import { Activity, Admin, AdminLog, Application, EmailToken, Image, Message, Notification, Project, Session, User } from '../models.js';
import { deleteAdmins, deletePhotos, deleteProjects, deleteStudents } from './removal.js';
import { contains } from './search.js';

const isDraft = (p) => p.status === 'draft' && !p.bannedAt;
const NOT_DRAFT = { $or: [{ status: { $ne: 'draft' } }, { bannedAt: { $ne: null } }] };
const words = (s) => s.split(' ');

/**
 * noun: for the log. fields: shown. search: fields matched against the search text. people, projects: fields holding ids,
 * shown with a name. hides(record): fields taken out because they are private. kept(req): records that can't be
 * deleted here. secretId: the _id stays on the server. remove(ids): when more than the record itself has to go.
 */
export const KINDS = {
  students: {
    model: User, noun: 'student', people: ['_id'], remove: deleteStudents,
    fields: words('name email studentId university department academicYear gender bio about skills interests availability links avatar portfolio experience achievements collaborations completedProjects experienceScore bookmarks settings isSample emailVerifiedAt bannedAt banReason lastActive createdAt'),
    search: words('name email studentId university department'), hides: () => ['password']
  },
  projects: {
    model: Project, noun: 'project', people: ['ownerId'], remove: deleteProjects,
    fields: words('title summary description ownerId status category projectType requiredSkills requiredRoles budget deadline duration experienceLevel collabMethod deliverables requirements notes picture teamMembers milestones featured isSample bannedAt banReason publishedAt createdAt'),
    search: words('title summary description category'), searchable: NOT_DRAFT,
    hides: (p) => (isDraft(p) ? words('title summary description category projectType requiredSkills requiredRoles budget deadline duration experienceLevel collabMethod deliverables requirements notes picture milestones') : [])
  },
  applications: {
    model: Application, noun: 'application', people: ['applicantId'], projects: ['projectId'],
    fields: words('projectId applicantId role status introduction relevantSkills experience contribution motivation createdAt'), search: words('role introduction experience contribution motivation')
  },
  messages: { model: Message, noun: 'message', people: ['senderId', 'receiverId'], fields: words('senderId receiverId timestamp readAt'), search: [], sort: 'timestamp', hides: () => ['content'] },
  notifications: {
    model: Notification, noun: 'notification', people: ['userId', 'fromId'], projects: ['projectId'],
    fields: words('userId type title description link projectId fromId read createdAt'), search: ['title'], hides: (n) => (n.type === 'message' ? ['description'] : [])
  },
  activity: { model: Activity, noun: 'team update', people: ['actorId'], projects: ['projectId'], fields: words('projectId actorId text createdAt'), search: [], hides: (a, drafts) => (drafts.has(a.projectId) ? ['text'] : []) },
  photos: { model: Image, noun: 'photo', people: ['ownerId'], fields: words('ownerId type createdAt'), search: [], remove: deletePhotos },
  admins: {
    model: Admin, noun: 'admin account', people: ['_id'], remove: deleteAdmins, fields: words('name email status avatar jobTitle phone university department bio about links lastActive createdAt'), search: ['name', 'email'], hides: () => ['password'],
    kept: (req) => ({ _id: req.user._id }), keptWhy: 'This is your own account.'
  },
  'sign-ins': {
    model: Session, noun: 'sign-in', people: ['userId'], fields: words('userId admin createdAt expiresAt'), search: [], secretId: true, hides: () => ['sign-in code'],
    kept: (req) => ({ _id: req.sessionId }), keptWhy: 'This is the browser you’re using now.'
  },
  links: {
    model: EmailToken, noun: 'emailed link', people: ['userId'], fields: words('userId kind expiresAt'), search: ['kind'], sort: 'expiresAt', secretId: true, hides: () => ['link'],
    kept: () => ({ kind: 'admin-review' }), keptWhy: 'The CampusConnect inbox needs this link to approve or remove an admin. It goes when you delete the admin account.'
  },
  log: { model: AdminLog, noun: 'log entry', nouns: 'log entries', people: ['adminId'], fields: words('adminName action targetType targetName targetId reason adminId createdAt'), search: words('adminName targetName action reason') }
};
export const count = (kind, n) => n + ' ' + (n === 1 ? KINDS[kind].noun : KINDS[kind].nouns || KINDS[kind].noun + 's');

const publicId = (kind, id) => (kind.secretId ? createHash('sha256').update('record:' + id).digest('hex').slice(0, 24) : id);

/** What the search text matches: the record's own text, or the name of a person or project it belongs to. */
export async function searchFilter(kind, q) {
  if (!q) return {};
  const like = (fields) => fields.map((k) => ({ [k]: contains(q) }));
  const any = kind.searchable ? [{ $and: [kind.searchable, { $or: like(kind.search) }] }] : like(kind.search);
  if (!kind.secretId) any.push({ _id: q });
  const people = (kind.people || []).filter((k) => k !== '_id');
  if (people.length) {
    const found = await Promise.all([User, Admin].map((M) => M.find({ $or: like(['name', 'email']) }, '_id').limit(500).lean()));
    const ids = [q, ...found.flat().map((u) => u._id)];
    any.push(...people.map((k) => ({ [k]: { $in: ids } })));
  }
  if (kind.projects) {
    const found = await Project.find({ $and: [NOT_DRAFT, { title: contains(q) }] }, '_id').limit(500).lean();
    any.push(...kind.projects.map((k) => ({ [k]: { $in: [q, ...found.map((p) => p._id)] } })));
  }
  return { $or: any };
}

/** Records as the admin sees them, and the names of the people and projects they mention: { id: name }. */
export async function views(kind, rows, req) {
  const ids = (fields) => [...new Set(rows.flatMap((r) => (fields || []).map((k) => r[k])).filter(Boolean))];
  const people = [...ids(kind.people), ...(kind.model === Project ? rows.flatMap((p) => p.teamMembers.map((m) => m.studentId)) : [])];
  const projects = [...ids(kind.projects), ...(kind.model === User ? rows.flatMap((u) => u.bookmarks) : [])];
  const [users, admins, posts, kept] = await Promise.all([
    User.find({ _id: { $in: people } }, 'name').lean(), Admin.find({ _id: { $in: people } }, 'name').lean(), Project.find({ _id: { $in: projects } }, 'title status bannedAt').lean(),
    kind.kept ? kind.model.find({ $and: [{ _id: { $in: rows.map((r) => r._id) } }, kind.kept(req)] }, '_id').lean() : []
  ]);
  const drafts = new Set(posts.filter(isDraft).map((p) => p._id)), keep = new Set(kept.map((k) => k._id));
  const items = rows.map((r) => {
    const hidden = kind.hides ? kind.hides(r, drafts) : [];
    const shown = kind.fields.filter((k) => r[k] !== undefined && !hidden.includes(k)).map((k) => [k, r[k]]);
    return { ...Object.fromEntries(shown), id: publicId(kind, r._id), hidden, kept: keep.has(r._id) ? kind.keptWhy : '' };
  });
  return { items, names: Object.fromEntries([...users, ...admins].map((u) => [u._id, u.name]).concat(posts.map((p) => [p._id, isDraft(p) ? 'A private draft' : p.title]))) };
}

/** The records an admin picked, or all of them, without the ones that can't be deleted here. */
export async function picked(kind, ids, req) {
  let filter = {};
  if (ids && kind.secretId) filter = { _id: { $in: (await kind.model.find({}, '_id').lean()).map((r) => r._id).filter((id) => ids.includes(publicId(kind, id))) } };
  else if (ids) filter = { _id: { $in: ids } };
  return kind.model.find(kind.kept ? { $and: [filter, { $nor: [kind.kept(req)] }] } : filter, 'name title status bannedAt ownerId isSample').lean();
}

export const remove = (kind, ids) => (kind.remove ? kind.remove(ids) : kind.model.deleteMany({ _id: { $in: ids } }));
export const recordName = (r) => r.name || (isDraft(r) ? 'A private draft' : r.title) || '';
