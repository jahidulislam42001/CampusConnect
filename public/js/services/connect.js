/**
 * Picks the data source, then resolves CC.ready:
 *
 *   server  the site has its backend: CC.api = CC.serverApi
 *   demo    no backend (opened from disk, static hosting, or no database set up
 *           yet), or the visitor logged in as the demo student: CC.api = CC.demoApi
 *
 * If a backend exists but can't be reached, CC.ready rejects and app.js shows a
 * retry screen. It never falls back to the demo then, so nobody mistakes sample
 * data for their own account.
 */
(function (CC) {
  'use strict';
  const DEMO = 'cc:demo';     // "this visitor is trying the demo account"
  const SERVER = 'cc:server'; // "this site had a backend last time"
  const read = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const write = (k, on) => { try { if (on) localStorage.setItem(k, '1'); else localStorage.removeItem(k); } catch (e) { /* storage unavailable */ } };

  CC.enterDemo = () => write(DEMO, true);
  CC.leaveDemo = () => { write(DEMO, false); CC.store.clearSession(); };

  function use(api, byChoice) {
    CC.api = api;
    CC.demoByChoice = !!byChoice;
    document.documentElement.dataset.api = api.mode;
  }
  use(CC.demoApi); // so that nothing breaks if a script reads CC.api early

  function choose() {
    if (location.protocol === 'file:') return use(CC.demoApi);
    if (read(DEMO)) {
      if (CC.store.getSession()) return use(CC.demoApi, true);
      write(DEMO, false);
    }
    // Known backend and nobody signed in: draw the page without waiting for the server.
    if (read(SERVER) && !/(?:^|; )cc_signed_in=1/.test(document.cookie)) return use(CC.serverApi);
    return CC.serverApi.load().then(
      () => { write(SERVER, true); use(CC.serverApi); },
      (err) => {
        const absent = err.code === 'not_configured' || (err.code === 'bad_response' && (err.status === 200 || err.status === 404 || err.status === 405));
        if (!absent) throw err;
        write(SERVER, false); use(CC.demoApi);
      });
  }

  /** The database was disconnected since the last visit: start again without the shortcut above. */
  window.addEventListener('unhandledrejection', (e) => {
    if (e.reason && e.reason.code === 'not_configured' && read(SERVER)) { write(SERVER, false); location.reload(); }
  });

  CC.ready = Promise.resolve().then(choose);
})(window.CC = window.CC || {});
