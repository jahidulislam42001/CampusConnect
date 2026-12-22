/**
 * Gives an account a new password and signs it out everywhere.
 *   npm run set-password -- student@university.edu
 * The new password is typed in, so it doesn't end up in your shell history.
 */
import readline from 'node:readline/promises';
import { connect, disconnect } from '../db.js';
import { hashPassword } from '../lib/passwords.js';
import { newPassword } from '../lib/schemas.js';
import { Session, User } from '../models.js';

const email = process.argv[2];
if (!email) { console.error('Usage: npm run set-password -- student@university.edu'); process.exit(1); }
try {
  await connect();
  const user = await User.findOne({ emailKey: email.trim().toLowerCase() });
  if (!user) throw new Error('No account uses ' + email);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const password = newPassword.safeParse(await rl.question('New password for ' + user.name + ': '));
  rl.close();
  if (!password.success) throw new Error(password.error.issues[0].message);
  await User.updateOne({ _id: user._id }, { $set: { passwordHash: await hashPassword(password.data), emailVerifiedAt: user.emailVerifiedAt || new Date() } });
  await Session.deleteMany({ userId: user._id });
  console.log('Done. ' + user.name + ' can log in with the new password.');
} catch (err) { console.error(err.message); process.exitCode = 1; }
await disconnect();
