/** What each request may contain. Unknown keys are dropped; wrong ones get a readable message. */
import { z } from 'zod';
import * as ref from '../reference.js';
import { badRequest } from './errors.js';

const UNI_EMAIL = /@([a-z0-9-]+\.)*(ac\.bd|edu\.bd|edu|ac\.uk|edu\.[a-z]{2})$/i; // same rule as public/js/components/forms.js

const text = (label, max, min = 0) => z.string({ error: label + ' is required.' }).trim()
  .min(min, min <= 1 ? label + ' is required.' : label + ' needs at least ' + min + ' characters.')
  .max(max, label + ' must be ' + max + ' characters or fewer.');
const oneOf = (label, values) => z.enum(values, { error: 'Choose a valid ' + label + '.' });
const url = (label) => z.union([z.literal(''), z.string().trim().max(500, label + ' is too long.').regex(/^https?:\/\/[^\s"'<>]+$/i, label + ' must start with https://')], { error: label + ' must be a link that starts with https://' });
const list = (label, item, max) => z.array(item, { error: label + ' must be a list.' }).max(max, label + ': ' + max + ' at most.');
const localId = z.string().regex(/^[\w-]{1,60}$/, 'Something went wrong with that item. Reload and try again.');
const uniqueSkills = (max) => list('Skills', text('Skill', 40, 1), max).transform((v) => v.filter((s, i) => v.findIndex((o) => o.toLowerCase() === s.toLowerCase()) === i));

const name = text('Full name', 80, 3);
const email = text('Email', 120, 1).regex(/^[^\s@<>"']+@[^\s@<>"']+$/, 'Enter an email like name@university.edu.');
export const uniEmail = email.regex(UNI_EMAIL, 'Use your university email (ending in .edu or .ac.bd).');
const studentId = z.string({ error: 'Student ID is required.' }).trim().regex(/^[A-Za-z0-9-]{5,16}$/, 'Student IDs are 5–16 letters, numbers or dashes.');

/** Same score as the strength meter in public/js/components/forms.js; 2 or more is accepted. */
const passwordScore = (v) => [v.length >= 8, v.length >= 12, /[a-z]/.test(v) && /[A-Z]/.test(v), /\d/.test(v), /[^A-Za-z0-9]/.test(v)].filter(Boolean).length;
export const newPassword = z.string({ error: 'Password is required.' }).min(8, 'Use at least 8 characters.').max(200, 'That password is too long.')
  .refine((v) => passwordScore(v) >= 2, 'Use 8+ characters with a mix of letters, numbers or symbols.');

export const register = z.object({
  name, email: uniEmail, studentId, password: newPassword,
  university: oneOf('university', ref.UNIVERSITIES), department: oneOf('department', ref.DEPARTMENTS), academicYear: oneOf('academic year', ref.ACADEMIC_YEARS),
  gender: oneOf('gender', ref.GENDERS)
});
export const login = z.object({ email: z.string().max(200), password: z.string().max(200), remember: z.boolean().default(false), as: z.enum(['student', 'admin']).default('student') });
const linkToken = z.string({ error: 'This link is incomplete. Open it from the email again.' }).regex(/^[\w-]{43}$/, 'This link is incomplete. Open it from the email again.');
export const emailOnly = z.object({ email });
export const adminSignup = z.object({ name, email, password: newPassword });
export const adminCode = z.object({ ticket: linkToken, code: z.string({ error: 'Enter the 6-digit code.' }).trim().regex(/^\d{6}$/, 'Enter the 6-digit code from the email.') });
export const adminRequest = z.object({ token: linkToken });
export const adminTicket = z.object({ ticket: linkToken });
export const adminDecision = z.object({ token: linkToken, approve: z.boolean() });
export const confirmEmail = z.object({ token: linkToken });
export const resetPassword = z.object({ token: linkToken, next: newPassword, as: z.enum(['student', 'admin']).default('student') });
export const changePassword = z.object({ current: z.string().max(200), next: newPassword });

const image = z.string().max(1500000, 'That image is too large. Choose one under 1 MB.').nullish(); // contents are checked in lib/images.js
const links = z.object({ github: url('GitHub link'), linkedin: url('LinkedIn link'), website: url('Website link'), dribbble: url('Dribbble link'), instagram: url('Instagram link') }).partial();
export const profile = z.object({
  name, email, studentId,
  university: oneOf('university', ref.UNIVERSITIES), department: oneOf('department', ref.DEPARTMENTS),
  academicYear: oneOf('academic year', ref.ACADEMIC_YEARS), availability: oneOf('availability', ref.AVAILABILITY_IDS),
  bio: text('Introduction', 120), about: text('About you', 1000), skills: uniqueSkills(20),
  links, avatar: image, gender: oneOf('gender', ref.GENDERS).nullable(),
  portfolio: list('Portfolio', z.object({
    id: localId, title: text('Project title', 120, 1), description: text('Description', 300), category: oneOf('category', ref.CATEGORY_IDS),
    tech: list('Technologies', text('Technology', 40, 1), 8).default([]), github: url('GitHub link').default(''), demo: url('Live demo link').default(''), thumb: image
  }), 20),
  experience: list('Experience', z.object({ id: localId, role: text('Role', 120, 1), org: text('Organisation', 120, 1), period: text('When', 60, 1), description: text('What you did', 240).default('') }), 30),
  achievements: list('Achievements', z.object({
    id: localId, title: text('Achievement', 160, 1), year: text('Year', 20, 1), detail: text('Detail', 300).default(''),
    link: url('Link').optional(), photos: list('Photos', z.string().max(1500000), 6).optional()
  }), 30)
}).partial();

export const settings = z.object({
  profileVisibility: oneOf('visibility', ['public', 'students', 'private']), portfolioVisibility: oneOf('visibility', ['public', 'private']),
  notifyApplications: z.boolean(), notifyProjects: z.boolean(), notifyInvites: z.boolean(), notifyMessages: z.boolean(), emailDigest: z.boolean()
}).partial();

/** An admin's own profile. Everything but the name may be empty; the email stays the approved one. */
const orEmpty = (schema) => z.union([z.literal(''), schema]);
export const adminProfile = z.object({
  name, avatar: image, jobTitle: text('Role', 80), links, bio: text('Introduction', 120), about: text('About you', 1000),
  phone: orEmpty(z.string().trim().regex(/^\+?[\d\s()-]{6,20}$/, 'Enter a phone number like +880 1712 345678.')),
  university: orEmpty(oneOf('university', ref.UNIVERSITIES)), department: orEmpty(oneOf('department', ref.DEPARTMENTS))
}).partial();

/** Drafts may be incomplete; checkPublishable() below runs before a project goes live. */
const projectFields = {
  title: text('Project title', 90, 1), summary: text('One-line summary', 140), description: text('Project description', 1500),
  category: oneOf('category', ref.CATEGORY_IDS), projectType: oneOf('project type', ref.PROJECT_TYPE_IDS),
  requiredSkills: uniqueSkills(12),
  requiredRoles: list('Roles', z.object({ title: text('Role', 80, 1), count: z.coerce.number().int().min(1, 'Each role needs at least 1 person.').max(10, 'Each role can have up to 10 people.') }), 8)
    .transform((v) => v.map((r, i) => ({ id: 'r' + (i + 1), ...r }))),
  experienceLevel: oneOf('experience level', ref.EXPERIENCE_LEVELS), collabMethod: oneOf('collaboration method', ref.COLLAB_METHODS),
  budget: z.object({ amount: z.number().int('Use a whole number for the budget.').min(1, 'Enter a budget.').max(10000000, 'That budget is too high.'), unit: z.enum(['fixed', 'month']) }, { error: 'Enter a valid budget.' }).nullable(),
  deadline: z.iso.datetime({ error: 'Pick a deadline.' }).transform((v) => new Date(v)),
  duration: text('Duration', 40, 1),
  deliverables: list('Deliverables', text('Deliverable', 600, 1), 30), requirements: list('Requirements', text('Requirement', 500, 1), 30),
  notes: text('Notes', 500),
  picture: image // the owner's own photo; without one the page draws a picture
};
export const projectCreate = z.object({ ...projectFields, notes: projectFields.notes.default(''), status: oneOf('status', ['draft', 'active']) });
export const projectUpdate = z.object({ ...projectFields, status: oneOf('status', ['draft', 'active', 'completed']) }).partial();

export function checkPublishable(p) {
  if (p.title.length < 10) throw badRequest('Project title needs at least 10 characters before you can publish.');
  if (p.summary.length < 20) throw badRequest('One-line summary needs at least 20 characters before you can publish.');
  if (p.description.length < 80) throw badRequest('Project description needs at least 80 characters before you can publish.');
  if (!p.requiredSkills.length) throw badRequest('Add at least one required skill before you publish.');
  if (!p.requiredRoles.length) throw badRequest('Add at least one role before you publish.');
  if (!p.deliverables.length) throw badRequest('Add at least one deliverable before you publish.');
}

export const application = z.object({
  role: text('Role', 80, 1), relevantSkills: uniqueSkills(10).refine((v) => v.length, 'Add at least one skill.'),
  introduction: text('Short introduction', 400, 30), experience: text('Previous experience', 600, 20),
  contribution: text('Expected contribution', 500, 20), motivation: text('Why you want to join', 500, 20)
});
export const applicationStatus = z.object({ status: oneOf('status', ['accepted', 'rejected', 'withdrawn']) });
export const memberRole = z.object({ role: text('Role', 80, 1) });
export const invitation = z.object({ studentId: z.string().max(60), role: text('Role', 80, 1), note: text('Note', 300).default('') });
export const milestone = z.object({ title: text('Milestone', 120, 1), date: z.iso.datetime({ error: 'Pick a due date.' }).transform((v) => new Date(v)) });
export const milestoneDone = z.object({ done: z.boolean() });
export const message = z.object({ content: text('Message', 2000, 1) });
export const adminReason = z.object({ reason: text('Reason', 300, 3) });
export const adminProject = z.object({ featured: z.boolean() });
export const notificationRead = z.object({ read: z.boolean() });

/* ---- Query strings: ?skills=React&skills=Python arrives as a string or an array ---- */
const many = z.preprocess((v) => (v === undefined ? [] : [].concat(v)), z.array(z.string().max(100)).max(50));
export const studentQuery = z.object({
  q: z.string().trim().max(100).default(''), skills: many, departments: many, categories: many, availability: many,
  excludeMe: z.stringbool().default(false), sort: z.enum(['recent', 'experienced', 'projects']).catch('recent')
});
export const projectQuery = z.object({
  q: z.string().trim().max(100).default(''), categories: many, types: many, skills: many, departments: many,
  paid: z.enum(['all', 'paid', 'unpaid']).catch('all'), deadline: z.union([z.literal('any'), z.coerce.number().int().min(0).max(3650)]).catch('any'),
  bookmarked: z.stringbool().default(false), status: z.enum(['active', 'completed']).catch('active'),
  sort: z.enum(['newest', 'deadline', 'applicants', 'budget', 'match']).catch('newest')
});

export const adminQuery = z.object({ q: z.string().trim().max(100).default(''), status: z.string().max(20).default('all'), page: z.coerce.number().int().min(1).max(100000).catch(1) });

/** Records to delete: the ones picked, or all of a kind once the admin typed "delete" and its name. */
export const adminDelete = z.union([z.strictObject({ ids: z.array(z.string().max(100)).min(1).max(100) }), z.strictObject({ all: z.literal(true), confirm: z.string().max(60) })], { error: 'Choose what to delete.' });

export function parse(schema, input) {
  const result = schema.safeParse(input ?? {});
  if (!result.success) throw badRequest(result.error.issues[0].message);
  return result.data;
}
