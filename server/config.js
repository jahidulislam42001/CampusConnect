/** Environment settings. Locally they come from .env, on Vercel from the project's Environment Variables. */
try { process.loadEnvFile(); } catch { /* no .env file: use the real environment */ }

export const config = {
  get mongoUri() { return process.env.MONGODB_URI || ''; },
  /** Only needed to override the database named in the connection string. */
  get mongoDb() { return process.env.MONGODB_DB || ''; },
  /** Fill an empty database with the sample students and projects. */
  get seedSamples() { return process.env.SEED_SAMPLES !== 'false'; },
  port: Number(process.env.PORT) || 3000,
  onVercel: !!process.env.VERCEL
};
