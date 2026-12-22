/** Runs the whole site on your own computer: npm start */
import { config } from './config.js';
import { createApp } from './app.js';
import { connect } from './db.js';

createApp().listen(config.port, (err) => {
  if (err) { console.error(err.message); process.exit(1); }
  console.log('CampusConnect is running at http://localhost:' + config.port);
  connect().then(() => console.log('Connected to MongoDB.'), (e) => console.warn(e.message + ' The site runs as a browser-only demo until MONGODB_URI works (see .env.example).'));
});
