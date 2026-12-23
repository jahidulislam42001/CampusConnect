/** Deletes projects and accounts together with everything that belongs to them. */
import { Activity, Application, EmailToken, Image, Message, Notification, Project, Session, User } from '../models.js';

export async function deleteProjects(ids) {
  if (!ids.length) return;
  await Project.deleteMany({ _id: { $in: ids } });
  await Promise.all([
    Application.deleteMany({ projectId: { $in: ids } }), Activity.deleteMany({ projectId: { $in: ids } }), Notification.deleteMany({ projectId: { $in: ids } }),
    User.updateMany({ bookmarks: { $in: ids } }, { $pull: { bookmarks: { $in: ids } } })
  ]);
}

/** Closes the account first and removes the profile last, so a deletion that stops halfway can simply be run again. */
export async function deleteStudent(id) {
  await User.updateOne({ _id: id }, { $set: { bannedAt: new Date(), banReason: 'This account is being deleted.' } });
  await Promise.all([Session.deleteMany({ userId: id }), EmailToken.deleteMany({ userId: id })]);
  const own = await Project.find({ ownerId: id }, '_id').lean();
  await deleteProjects(own.map((p) => p._id));
  await Promise.all([
    Project.updateMany({ 'teamMembers.studentId': id }, { $pull: { teamMembers: { studentId: id } } }),
    Application.deleteMany({ applicantId: id }), Activity.deleteMany({ actorId: id }),
    Message.deleteMany({ $or: [{ senderId: id }, { receiverId: id }] }),
    Notification.deleteMany({ $or: [{ userId: id }, { fromId: id }] }), Image.deleteMany({ ownerId: id })
  ]);
  await User.deleteOne({ _id: id });
}
