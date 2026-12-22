/**
 * Live chat on Vercel: the same app as index.js, in a function of its own
 * because it may stay open for minutes and stops when the browser leaves.
 */
import { createApp } from '../server/app.js';

export default createApp();
