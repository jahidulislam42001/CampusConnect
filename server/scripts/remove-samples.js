/**
 * Deletes the fictional students and projects, once the site has real ones.
 *   npm run remove-samples            shows what would go
 *   npm run remove-samples -- --yes   deletes it
 * Real accounts and their projects are kept.
 */
import { connect, disconnect } from '../db.js';
import { Activity, Application, Notification, Project, User } from '../models.js';

try {
  await connect();
  const users = (await User.find({ isSample: true, passwordHash: null }, '_id').lean()).map((u) => u._id);
  const projects = (await Project.find({ isSample: true }, '_id').lean()).map((p) => p._id);
  console.log(users.length + ' sample students and ' + projects.length + ' sample projects.');
  if (!process.argv.includes('--yes')) console.log('Nothing deleted. Add -- --yes to delete them.');
  else {
    await Promise.all([Application, Activity, Notification].map((M) => M.deleteMany({ projectId: { $in: projects } })));
    await User.updateMany({}, { $pull: { bookmarks: { $in: projects } } });
    await Project.deleteMany({ _id: { $in: projects } });
    await User.deleteMany({ _id: { $in: users } });
    console.log('Deleted.');
  }
} catch (err) { console.error(err.message); process.exitCode = 1; }
await disconnect();
