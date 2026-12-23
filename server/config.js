/** Environment settings. Locally they come from .env, on Vercel from the project's Environment Variables. */
try { process.loadEnvFile(); } catch { /* no .env file: use the real environment */ }

export const config = {
  get mongoUri() { return process.env.MONGODB_URI || ''; },
  /** Only needed to override the database named in the connection string. */
  get mongoDb() { return process.env.MONGODB_DB || ''; },
  /** Fill an empty database with the sample students and projects. */
  get seedSamples() { return process.env.SEED_SAMPLES !== 'false'; },
  /** Emails are switched off until SMTP_USER and SMTP_PASSWORD are set. */
  get smtp() {
    const env = process.env, host = env.SMTP_HOST || 'smtp.gmail.com';
    const password = env.SMTP_PASSWORD || '';
    return {
      host, port: Number(env.SMTP_PORT) || 465, user: env.SMTP_USER || '', from: env.MAIL_FROM || env.SMTP_USER || '',
      password: host === 'smtp.gmail.com' ? password.replace(/\s/g, '') : password // Google shows app passwords with spaces
    };
  },
  /** CampusConnect's own mailbox: gets the emails asking to approve or reject a new admin. */
  get adminInbox() { return process.env.ADMIN_INBOX || 'jahidulislam42001@gmail.com'; },
  /** Where links in emails point. Never taken from the request, which a visitor controls. */
  get siteUrl() {
    const env = process.env;
    if (env.SITE_URL) return env.SITE_URL.replace(/\/+$/, '');
    const host = env.VERCEL_ENV === 'preview' ? env.VERCEL_BRANCH_URL : env.VERCEL_PROJECT_PRODUCTION_URL;
    return host ? 'https://' + host : env.VERCEL ? '' : 'http://localhost:' + this.port;
  },
  port: Number(process.env.PORT) || 3000,
  onVercel: !!process.env.VERCEL,
  get isPreview() { return process.env.VERCEL_ENV === 'preview'; }
};
