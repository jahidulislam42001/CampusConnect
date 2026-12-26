/** Deletes projects, accounts and photos together with everything that belongs to them. */
import { Activity, Admin, Application, EmailToken, Image, Message, Notification, Project, Session, User } from '../models.js';
import { idsOf } from './images.js';

export async function deleteProjects(ids) {
  if (!ids.length) return;
  const pictures = idsOf((await Project.find({ _id: { $in: ids }, picture: { $ne: null } }, 'picture').lean()).map((p) => p.picture));
  await Project.deleteMany({ _id: { $in: ids } });
  await Promise.all([
    Application.deleteMany({ projectId: { $in: ids } }), Activity.deleteMany({ projectId: { $in: ids } }), Notification.deleteMany({ projectId: { $in: ids } }),
    User.updateMany({ bookmarks: { $in: ids } }, { $pull: { bookmarks: { $in: ids } } }), Image.deleteMany({ _id: { $in: pictures } })
  ]);
}

/** Closes the accounts first and removes the profiles last, so a deletion that stops halfway can simply be run again. */
export async function deleteStudents(ids) {
  if (!ids.length) return;
  const these = { $in: ids };
  await User.updateMany({ _id: these }, { $set: { bannedAt: new Date(), banReason: 'This account is being deleted.' } });
  await Promise.all([Session.deleteMany({ userId: these }), EmailToken.deleteMany({ userId: these })]);
  const own = await Project.find({ ownerId: these }, '_id').lean();
  await deleteProjects(own.map((p) => p._id));
  await Promise.all([
    Project.updateMany({ 'teamMembers.studentId': these }, { $pull: { teamMembers: { studentId: these } } }),
    Application.deleteMany({ applicantId: these }), Activity.deleteMany({ actorId: these }),
    Message.deleteMany({ $or: [{ senderId: these }, { receiverId: these }] }),
    Notification.deleteMany({ $or: [{ userId: these }, { fromId: these }] }), Image.deleteMany({ ownerId: these })
  ]);
  await User.deleteMany({ _id: these });
}
export const deleteStudent = (id) => deleteStudents([id]);

export async function deleteAdmins(ids) {
  await Admin.deleteMany({ _id: { $in: ids } }); // first, so nobody signs in again meanwhile
  await Promise.all([Session.deleteMany({ userId: { $in: ids } }), EmailToken.deleteMany({ userId: { $in: ids } }), Image.deleteMany({ ownerId: { $in: ids } })]);
}

/** Takes the photos off the profiles and projects that show them, then deletes them. */
export async function deletePhotos(ids) {
  const urls = { $in: ids.map((id) => '/api/images/' + id) };
  await Promise.all([User, Admin].map((M) => M.updateMany({ avatar: urls }, { $set: { avatar: null } })));
  await Project.updateMany({ picture: urls }, { $set: { picture: null } });
  // Straight to the driver: portfolio and achievements have no schema of their own for Mongoose to check filters against.
  await User.collection.updateMany({ 'portfolio.thumb': urls }, { $set: { 'portfolio.$[w].thumb': null } }, { arrayFilters: [{ 'w.thumb': urls }] });
  await User.collection.updateMany({ 'achievements.photos': urls }, { $pull: { 'achievements.$[a].photos': urls } }, { arrayFilters: [{ 'a.photos': urls }] });
  await Image.deleteMany({ _id: { $in: ids } });
}
