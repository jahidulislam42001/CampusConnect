/**
 * Persistence layer for the front-end simulation.
 * Wraps localStorage with JSON (de)serialisation and seeds each collection
 * from the sample data on first use.
 *
 * Used by the in-browser demo only (js/services/api.js and connect.js);
 * nothing in components or pages talks to this file directly.
 */
(function (CC) {
  'use strict';

  const PREFIX = 'cc:v1:';
  const SEEDS = {
    students: () => CC.data.students,
    projects: () => CC.data.projects,
    applications: () => CC.data.applications,
    notifications: () => CC.data.notifications,
    messages: () => CC.data.messages,
    teamActivity: () => CC.data.teamActivity,
    adminLog: () => [],
    adminProfile: () => ({}), // what the demo admin changed about themselves
    bookmarks: () => ({ 'stu-01': ['p-02', 'p-07'] }),
    settings: () => ({})
  };

  const memory = {}; // fallback when storage is unavailable (private mode, quotas)

  function storageOk() {
    try { localStorage.setItem(PREFIX + 't', '1'); localStorage.removeItem(PREFIX + 't'); return true; } catch (e) { return false; }
  }
  const canPersist = storageOk();

  /* Seed upgrades: when sample records are added or corrected, apply them to
     data a visitor already has in localStorage (everything else they changed
     is kept). To ship a change, add a step below and bump SEED_VERSION.
     add: ids to insert at the start if missing; refresh: ids to overwrite;
     fill: a field to copy to records that don't have it yet. */
  const SEED_STEPS = [
    { version: 2, key: 'students', add: ['stu-uiu-01', 'stu-uiu-02'] },
    { version: 3, key: 'students', refresh: ['stu-uiu-01'] },
    { version: 4, key: 'students', refresh: ['stu-uiu-02'] },
    { version: 5, key: 'students', refresh: ['stu-uiu-02'] },
    { version: 6, key: 'students', refresh: ['stu-uiu-02'] },
    { version: 7, key: 'students', fill: 'gender' }
  ];
  const SEED_VERSION = 7;
  function upgradeSeeds() {
    const from = read('seed-version') || 1;
    if (from >= SEED_VERSION) return;
    SEED_STEPS.filter((st) => st.version > from).forEach((st) => {
      const current = read(st.key);
      if (!Array.isArray(current)) return; // not seeded yet: the fresh seed already has it
      const seed = JSON.parse(JSON.stringify(SEEDS[st.key]()));
      let next = current;
      if (st.refresh) next = next.map((x) => (st.refresh.includes(x.id) && seed.find((y) => y.id === x.id)) || x);
      if (st.fill) next.forEach((x) => { const y = seed.find((z) => z.id === x.id); if (y && x[st.fill] === undefined) x[st.fill] = y[st.fill]; });
      if (st.add) { const have = new Set(next.map((x) => x.id)); next = seed.filter((x) => st.add.includes(x.id) && !have.has(x.id)).concat(next); }
      write(st.key, next);
    });
    write('seed-version', SEED_VERSION);
  }

  function read(key) {
    try {
      const raw = canPersist ? localStorage.getItem(PREFIX + key) : memory[key];
      return raw == null ? undefined : JSON.parse(raw);
    } catch (e) { return undefined; }
  }

  function write(key, value) {
    const raw = JSON.stringify(value);
    try { if (canPersist) localStorage.setItem(PREFIX + key, raw); else memory[key] = raw; }
    catch (e) { memory[key] = raw; console.warn('[store] could not persist', key, e); }
  }

  let upgraded = false;
  const store = {
    get(key) {
      if (!upgraded) { upgraded = true; upgradeSeeds(); }
      let value = read(key);
      if (value === undefined && SEEDS[key]) {
        value = JSON.parse(JSON.stringify(SEEDS[key]()));
        write(key, value);
      }
      return value;
    },
    set: write,
    remove(key) { try { localStorage.removeItem(PREFIX + key); } catch (e) { /* ignore */ } delete memory[key]; },

    /** Wipe all demo data and the session — used by Settings > Reset demo data. */
    reset() {
      Object.keys(SEEDS).forEach(store.remove);
      store.remove('session'); store.remove('draft-project'); store.remove('seed-version');
      try { sessionStorage.removeItem(PREFIX + 'session'); } catch (e) { /* ignore */ }
    },

    /* Session lives in localStorage when "Remember me" is ticked, otherwise sessionStorage. */
    getSession() {
      try { return JSON.parse(localStorage.getItem(PREFIX + 'session') || sessionStorage.getItem(PREFIX + 'session') || 'null'); }
      catch (e) { return null; }
    },
    setSession(session, remember) {
      try {
        const raw = JSON.stringify(session);
        localStorage.removeItem(PREFIX + 'session'); sessionStorage.removeItem(PREFIX + 'session');
        (remember ? localStorage : sessionStorage).setItem(PREFIX + 'session', raw);
      } catch (e) { memory.session = JSON.stringify(session); }
    },
    clearSession() {
      try { localStorage.removeItem(PREFIX + 'session'); sessionStorage.removeItem(PREFIX + 'session'); } catch (e) { /* ignore */ }
      delete memory.session;
    }
  };

  CC.store = store;
})(window.CC = window.CC || {});
