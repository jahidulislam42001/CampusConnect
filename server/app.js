/** The Express app: JSON API under /api, and the static site for everything else. */
import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import { config } from './config.js';
import { connect } from './db.js';
import { ApiError, forbidden, notFound } from './lib/errors.js';
import { mailReady } from './lib/mail.js';
import { stream } from './lib/live.js';
import { loadUser, requireUser } from './lib/sessions.js';
import { admin } from './routes/admin.js';
import { applications } from './routes/applications.js';
import { auth } from './routes/auth.js';
import { conversations, notifications } from './routes/inbox.js';
import { projects } from './routes/projects.js';
import { site } from './routes/site.js';
import { students } from './routes/students.js';

/** Stops other websites from acting with a visitor's cookie (on top of SameSite=Lax). */
function sameOriginOnly(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  if (origin) {
    const host = URL.canParse(origin) ? new URL(origin).host : '';
    if (host !== req.get('host') && !(config.onVercel && host === req.get('x-forwarded-host'))) return next(forbidden('This request came from another website.'));
  }
  next();
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('etag', false);
  if (config.onVercel) app.set('trust proxy', 1); // Vercel sets the visitor's address and https in headers

  const api = express.Router();
  api.use((req, res, next) => { res.set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); next(); });
  api.use(sameOriginOnly);
  api.get('/health', (req, res) => { res.json({ ok: true, databaseConfigured: !!config.mongoUri, emailConfigured: mailReady() }); }); // answers without the database
  api.use(async (req, res, next) => { await connect(); next(); });
  api.use(express.json({ limit: '4mb' }));
  api.use(cookieParser());
  api.use(loadUser);
  api.get('/stream', requireUser, stream);
  api.use('/auth', auth);
  api.use('/students', students);
  api.use('/projects', projects);
  api.use('/applications', applications);
  api.use('/notifications', notifications);
  api.use('/conversations', conversations);
  api.use('/admin', admin);
  api.use(site);
  api.use(() => { throw notFound('There is nothing at this address.'); });
  api.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    let e = err;
    if (!(e instanceof ApiError)) {
      if (err.type === 'entity.too.large') e = new ApiError(413, 'too_large', 'That’s too much data at once. Use smaller images.');
      else if (err.status >= 400 && err.status < 500) e = new ApiError(err.status, 'invalid', 'The request couldn’t be read.');
      else { console.error('[api]', req.method, req.path, err); e = new ApiError(500, 'server_error', 'Something went wrong on our side. Try again in a moment.'); }
    }
    res.status(e.status).json({ error: { code: e.code, message: e.message } });
  });
  app.use('/api', api);

  // On Vercel the CDN serves these files and only /api reaches Express.
  app.use(express.static(path.join(import.meta.dirname, '..', 'public')));
  app.use((req, res) => { res.status(404).sendFile(path.join(import.meta.dirname, '..', 'public', '404.html')); });
  return app;
}
