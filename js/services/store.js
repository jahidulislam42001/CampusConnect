/**
 * Persistence layer for the front-end simulation.
 * Wraps localStorage with JSON (de)serialisation and seeds each collection
 * from the sample data on first use.
 *
 * BACKEND: once a real API exists, only js/services/api.js should change;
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
    bookmarks: () => ({ 'stu-01': ['p-02', 'p-07'] }),
    settings: () => ({})
  };

  const memory = {}; // fallback when storage is unavailable (private mode, quotas)

  function storageOk() {
    try { localStorage.setItem(PREFIX + 't', '1'); localStorage.removeItem(PREFIX + 't'); return true; } catch (e) { return false; }
  }
  const canPersist = storageOk();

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

  const store = {
    get(key) {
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
      store.remove('session'); store.remove('draft-project');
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
