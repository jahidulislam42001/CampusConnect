import { Router } from 'express';
import { Application, Project, User } from '../models.js';
import { conflict, forbidden, notFound } from '../lib/errors.js';
import { logActivity, notify } from '../lib/notify.js';
import { requireUser } from '../lib/sessions.js';
import * as present from '../lib/present.js';
import * as schemas from '../lib/schemas.js';

export const applications = Router();
applications.use(requireUser);

/** Applications I sent. */
applications.get('/', async (req, res) => {
  const list = await Application.find({ applicantId: req.user._id }).sort({ createdAt: -1 }).lean();
  // an owner may have moved the project back to drafts; the applicant still sees what they applied to
  const projects = await Project.find({ _id: { $in: list.map((a) => a.projectId) } }).lean();
  const byId = new Map((await present.projects(projects, req.user)).map((p) => [p.id, p]));
  res.json(list.map((a) => ({ ...present.applicationView(a), project: byId.get(a.projectId) || null })).filter((a) => a.project && a.project.owner));
});

/** The owner accepts or rejects; the applicant withdraws. Only pending applications can change. */
applications.patch('/:id', async (req, res) => {
  const { status } = schemas.parse(schemas.applicationStatus, req.body);
  const app = await Application.findById(req.params.id).lean();
  const project = app && await Project.findById(app.projectId).lean();
  const isApplicant = app && app.applicantId === req.user._id;
  if (!project || (!isApplicant && project.ownerId !== req.user._id)) throw notFound('Application not found');
  if ((status === 'withdrawn') !== isApplicant) throw forbidden(isApplicant ? 'Only the project owner can review applications.' : 'Only the applicant can withdraw an application.');

  if (!isApplicant && project.bannedAt) throw forbidden('An admin banned this project, so its applications are closed.');
  const applicant = status === 'accepted' && await User.findOne({ _id: app.applicantId, bannedAt: null }, 'name').lean();
  if (status === 'accepted' && !applicant) throw conflict('This student’s account isn’t available any more.');

  const saved = await Application.findOneAndUpdate({ _id: app._id, status: 'pending' }, { $set: { status, ...(status === 'withdrawn' ? { current: false } : {}) } }, { returnDocument: 'after' }).lean();
  if (!saved) throw conflict('This application has already been answered or withdrawn. Reload the page to see where it stands.');

  if (status === 'accepted') {
    const undo = () => Application.updateOne({ _id: app._id }, { $set: { status: 'pending' } });
    await Project.updateOne({ _id: project._id, 'teamMembers.studentId': { $ne: app.applicantId } }, { $push: { teamMembers: { studentId: app.applicantId, role: app.role, isLeader: false } } })
      .catch(async (err) => { await undo(); throw err; });
    await logActivity(project._id, req.user._id, 'accepted ' + applicant.name + ' as ' + app.role);
  }
  if (status !== 'withdrawn') {
    await notify(app.applicantId, {
      type: status, title: status === 'accepted' ? 'Proposal accepted' : 'Proposal not selected', description: project.title, projectId: project._id, fromId: req.user._id,
      link: status === 'accepted' ? 'team.html?project=' + project._id : 'applications.html'
    });
  }
  res.json(present.applicationView(saved));
});
