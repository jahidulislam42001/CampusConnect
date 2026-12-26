/**
 * MongoDB collections. Ids are strings (the frontend puts them in URLs).
 * Input is validated in lib/schemas.js before it gets here.
 */
import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const { Schema } = mongoose;
const id = (prefix) => ({ type: String, default: () => prefix + '-' + randomUUID().replaceAll('-', '').slice(0, 20) });
const now = { type: Date, default: Date.now };
const options = { versionKey: false, autoIndex: false, autoCreate: false, minimize: false, id: false };
const strings = { type: [String], default: [] };

const userSchema = new Schema({
  _id: id('stu'),
  name: { type: String, required: true },
  email: { type: String, required: true },
  emailKey: { type: String, required: true }, // lower-cased, unique
  studentId: { type: String, required: true },
  studentIdKey: { type: String, required: true }, // lower-cased, unique per university
  emailVerifiedAt: { type: Date, default: null }, // when they opened the link we emailed
  passwordHash: { type: String, default: null }, // null: nobody can log in to this account
  isSample: { type: Boolean, default: false },
  university: String, department: String, academicYear: String,
  gender: { type: String, default: null }, // for drawing their avatar; who may see it is decided in lib/present.js
  bio: { type: String, default: '' }, about: { type: String, default: '' },
  skills: strings, interests: strings,
  availability: { type: String, default: 'available' },
  links: { type: Schema.Types.Mixed, default: () => ({}) },
  avatar: { type: String, default: null },
  portfolio: { type: [Schema.Types.Mixed], default: [] },
  experience: { type: [Schema.Types.Mixed], default: [] },
  achievements: { type: [Schema.Types.Mixed], default: [] },
  collaborations: { type: [Schema.Types.Mixed], default: [] },
  completedProjects: { type: Number, default: 0 }, // finished before joining; completed projects here are added on read
  experienceScore: { type: Number, default: 0 },
  bookmarks: strings,
  settings: {
    profileVisibility: { type: String, default: 'public' },
    portfolioVisibility: { type: String, default: 'public' },
    notifyApplications: { type: Boolean, default: true },
    notifyProjects: { type: Boolean, default: true },
    notifyInvites: { type: Boolean, default: true },
    notifyMessages: { type: Boolean, default: true },
    emailDigest: { type: Boolean, default: false }
  },
  bannedAt: { type: Date, default: null }, banReason: { type: String, default: '' }, // set by an admin: can't log in, hidden everywhere
  lastActive: now, createdAt: now
}, options);
userSchema.index({ emailKey: 1 }, { unique: true });
userSchema.index({ university: 1, studentIdKey: 1 }, { unique: true });
userSchema.index({ lastActive: -1 });

/** The people who run the site. Not students: they have no profile and appear nowhere. See lib/admin.js. */
const adminSchema = new Schema({
  _id: id('adm'), name: { type: String, required: true }, email: { type: String, required: true },
  emailKey: { type: String, required: true }, // lower-cased, unique
  status: { type: String, default: 'pending' }, // pending | approved | rejected (also when access was taken away)
  passwordHash: { type: String, default: null }, // null until they open the link we emailed
  // Their profile. Only they and the other admins see it.
  avatar: { type: String, default: null }, jobTitle: { type: String, default: '' }, phone: { type: String, default: '' },
  university: { type: String, default: '' }, department: { type: String, default: '' },
  bio: { type: String, default: '' }, about: { type: String, default: '' }, links: { type: Schema.Types.Mixed, default: () => ({}) },
  lastActive: now, createdAt: now
}, options);
adminSchema.index({ emailKey: 1 }, { unique: true });

const projectSchema = new Schema({
  _id: id('p'),
  ownerId: { type: String, required: true },
  title: String, summary: String, description: String,
  category: String, projectType: String,
  requiredSkills: strings,
  requiredRoles: { type: [{ _id: false, id: String, title: String, count: Number }], default: [] },
  budget: { type: Schema.Types.Mixed, default: null }, // { amount, unit: 'fixed' | 'month' }
  deadline: Date, duration: String, experienceLevel: String, collabMethod: String,
  deliverables: strings, requirements: strings, notes: { type: String, default: '' },
  picture: { type: String, default: null }, // the owner's own photo; null: the page draws one
  status: { type: String, required: true }, // draft | active | completed
  featured: { type: Boolean, default: false },
  isSample: { type: Boolean, default: false },
  teamMembers: { type: [{ _id: false, studentId: String, role: String, isLeader: Boolean }], default: [] },
  milestones: { type: [{ _id: false, title: String, date: Date, done: Boolean }], default: [] },
  bannedAt: { type: Date, default: null }, banReason: { type: String, default: '' }, // set by an admin: only the owner and admins see it
  ownerBanned: { type: Boolean, default: false }, // copied from the owner's account, so lists can skip it
  publishedAt: { type: Date, default: null },
  createdAt: now
}, options);
projectSchema.index({ status: 1, createdAt: -1 });
projectSchema.index({ ownerId: 1 });
projectSchema.index({ 'teamMembers.studentId': 1, status: 1 });

const applicationSchema = new Schema({
  _id: id('a'),
  projectId: { type: String, required: true },
  applicantId: { type: String, required: true },
  role: String, introduction: String, relevantSkills: strings, experience: String, contribution: String, motivation: String,
  status: { type: String, default: 'pending' }, // pending | accepted | rejected | withdrawn
  current: { type: Boolean, default: true }, // false once withdrawn or removed from the team, so the student may apply again
  createdAt: now
}, options);
applicationSchema.index({ projectId: 1, applicantId: 1 }, { unique: true, partialFilterExpression: { current: true } });
applicationSchema.index({ applicantId: 1, createdAt: -1 });

const notificationSchema = new Schema({
  _id: id('n'),
  userId: { type: String, required: true },
  type: String, title: String, description: String, link: String,
  projectId: { type: String, default: null }, fromId: { type: String, default: null },
  read: { type: Boolean, default: false },
  createdAt: now
}, options);
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ projectId: 1 });

const messageSchema = new Schema({
  _id: id('m'),
  pair: { type: String, required: true }, // both student ids, sorted: one value per conversation
  senderId: String, receiverId: String, content: String,
  readAt: { type: Date, default: null },
  timestamp: now
}, options);
messageSchema.index({ pair: 1, timestamp: 1 });
messageSchema.index({ receiverId: 1, readAt: 1 });
messageSchema.index({ senderId: 1 });
messageSchema.index({ timestamp: 1 });

const activitySchema = new Schema({ _id: id('ta'), projectId: String, actorId: String, text: String, createdAt: now }, options);
activitySchema.index({ projectId: 1, createdAt: -1 });

/** Uploaded photos, served from /api/images/:id. */
const imageSchema = new Schema({ _id: id('img'), ownerId: String, type: String, data: Buffer, createdAt: now }, options);
imageSchema.index({ ownerId: 1 });

/** Signed-in browsers. _id is a hash of the cookie, so a leaked database can't be used to log in. */
const sessionSchema = new Schema({ _id: String, userId: String, admin: Boolean, createdAt: now, expiresAt: Date }, options);
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
sessionSchema.index({ userId: 1 });

/** Links and codes sent by email. _id is a hash of the link's token. signup: a new admin's details until they enter the code. */
const emailTokenSchema = new Schema({ _id: String, kind: String, userId: String, emailKey: String, expiresAt: Date, signup: Schema.Types.Mixed, tries: Number }, options);
emailTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
emailTokenSchema.index({ userId: 1 });

const rateLimitSchema = new Schema({ _id: String, count: Number, expiresAt: Date }, options);
rateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

/** What admins did. Kept after the student or project is gone. */
const adminLogSchema = new Schema({ _id: id('log'), adminId: String, adminName: String, action: String, targetType: String, targetId: String, targetName: String, reason: String, createdAt: now }, options);
adminLogSchema.index({ createdAt: -1 });

const metaSchema = new Schema({ _id: String, version: Number, at: Date, minutes: Number }, options);

export const User = mongoose.model('User', userSchema);
export const Admin = mongoose.model('Admin', adminSchema);
export const Project = mongoose.model('Project', projectSchema);
export const Application = mongoose.model('Application', applicationSchema);
export const Notification = mongoose.model('Notification', notificationSchema);
export const Message = mongoose.model('Message', messageSchema);
export const Activity = mongoose.model('Activity', activitySchema);
export const Image = mongoose.model('Image', imageSchema);
export const Session = mongoose.model('Session', sessionSchema);
export const EmailToken = mongoose.model('EmailToken', emailTokenSchema);
export const RateLimit = mongoose.model('RateLimit', rateLimitSchema);
export const AdminLog = mongoose.model('AdminLog', adminLogSchema);
export const Meta = mongoose.model('Meta', metaSchema);

/** Projects other students may see: not banned, and neither is their owner. */
export const LISTED = { bannedAt: null, ownerBanned: { $ne: true } };

export const newId = (prefix) => id(prefix).default();
export const pairKey = (a, b) => [a, b].sort().join('|');
