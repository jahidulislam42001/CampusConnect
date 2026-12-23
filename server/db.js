/** Database connection and first-run setup (indexes + sample records). */
import mongoose from 'mongoose';
import { config } from './config.js';
import { ApiError } from './lib/errors.js';
import * as models from './models.js';
import { sampleData } from './reference.js';

mongoose.set('bufferCommands', false); // fail straight away instead of queueing while disconnected
mongoose.set('strictQuery', true);

const SETUP_VERSION = 4; // raise when indexes or stored fields change
let ready = null;

/** Connects once and reuses the connection, also between serverless invocations. */
export function connect() {
  if (!config.mongoUri) return Promise.reject(new ApiError(503, 'not_configured', 'The database isn’t set up yet.'));
  if (!ready) {
    ready = open().catch((err) => {
      ready = null; // let the next request try again
      console.error('[db]', err.message);
      throw new ApiError(503, 'db_unavailable', 'We can’t reach the database right now. Try again in a moment.');
    });
  }
  return ready;
}

export async function disconnect() { ready = null; await mongoose.disconnect(); }

function databaseName(uri) {
  if (config.mongoDb) return config.mongoDb;
  const inUri = uri.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]+)/);
  return inUri ? decodeURIComponent(inUri[1]) : 'campusconnect';
}

async function open() {
  if (mongoose.connection.readyState !== 1) {
    await mongoose.connect(config.mongoUri, { dbName: databaseName(config.mongoUri), serverSelectionTimeoutMS: 8000, maxPoolSize: 10, maxIdleTimeMS: 60000 });
  }
  const done = await models.Meta.findById('setup').lean();
  if (done && done.version >= SETUP_VERSION) return;
  // Safe to run twice at once (two servers starting together): every step is idempotent.
  for (const name of ['User', 'Admin', 'Project', 'Application', 'Notification', 'Message', 'Activity', 'Image', 'Session', 'EmailToken', 'RateLimit', 'AdminLog']) {
    await models[name].createIndexes();
  }
  if (!done && config.seedSamples) await seed();
  // Profiles that came with the site have no password and nobody signed up for them, so there is nothing to confirm.
  await models.User.updateMany({ passwordHash: null, emailVerifiedAt: null }, { $set: { emailVerifiedAt: new Date() } });
  await models.Meta.updateOne({ _id: 'setup' }, { $set: { version: SETUP_VERSION, at: new Date() } }, { upsert: true });
}

/** The two real students in the sample file; everyone else in it is fictional. */
const REAL_STUDENTS = ['stu-uiu-01', 'stu-uiu-02'];

async function seed() {
  const s = sampleData();
  const insertMissing = (Model, docs) => Model.bulkWrite(docs.map(({ _id, ...doc }) => ({ updateOne: { filter: { _id }, update: { $setOnInsert: doc }, upsert: true } })), { ordered: false });
  const withId = ({ id, ...rest }) => ({ _id: id, ...rest });

  // Sample accounts get no password: the one in the frontend's files is public, so nobody may log in with it here.
  const finished = (id) => s.projects.filter((p) => p.status === 'completed' && p.teamMembers.some((m) => m.studentId === id)).length;
  await insertMissing(models.User, s.students.map((x) => {
    const { password, ...u } = withId(x);
    return { ...u, emailKey: u.email.toLowerCase(), studentIdKey: u.studentId.toLowerCase(), passwordHash: null, isSample: !REAL_STUDENTS.includes(u._id), completedProjects: Math.max(0, u.completedProjects - finished(u._id)) };
  }));
  await insertMissing(models.Project, s.projects.map((x) => ({ ...withId(x), isSample: true, publishedAt: x.status === 'draft' ? null : x.createdAt })));
  await insertMissing(models.Application, s.applications.map((x) => ({ ...withId(x), current: x.status !== 'withdrawn' })));
  await insertMissing(models.Activity, s.activity.map(withId));
}
