/**
 * CC.serverApi — the same methods as CC.demoApi (api.js), backed by the
 * Express server under /api. connect.js decides which of the two becomes CC.api.
 *
 * Most methods return a Promise. A few are read synchronously while a page is
 * being drawn (currentUser, getSync, existing, unread counts); those answer
 * from a small cache filled by the responses that arrive before them.
 */
(function (CC) {
  'use strict';
  const demo = CC.demoApi;
  const DEMO_EMAIL = 'nafisa.rahman@g.bracu.ac.bd';
  const DEMO_EMAILS = [DEMO_EMAIL, demo.auth.ADMIN_EMAIL];
  const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));
  const enc = encodeURIComponent;

  /* ---------------------------------------------------------------- Cache */
  let me = null;
  const counts = { messages: 0, notifications: 0 };
  let notes = null;            // notifications, once the list has been loaded
  const people = new Map();    // students seen in any response, by id
  const applied = new Map();   // my open application per project id

  function seeStudent(s) { if (s) people.set(s.id, Object.assign({}, people.get(s.id), s)); return s; }
  function setMe(s) { me = s; seeStudent(s); return clone(s); }
  function seeProject(p) {
    seeStudent(p.owner);
    p.teamMembers.forEach((m) => seeStudent(m.student));
    if (p.myApplication) applied.set(p.id, p.myApplication); else applied.delete(p.id);
    return p;
  }
  const seeProjects = (list) => { list.forEach(seeProject); return list; };
  function countNotes() { if (notes) counts.notifications = notes.filter((n) => !n.read).length; }

  /* ------------------------------------------------------------- Requests */
  function apiError(message, code, status) { const e = new Error(message); e.code = code; e.status = status; e.isApi = true; return e; }

  function request(method, path, body) {
    const options = { method: method, credentials: 'same-origin', headers: { Accept: 'application/json' } };
    if (body !== undefined) { options.headers['Content-Type'] = 'application/json'; options.body = JSON.stringify(body); }
    return fetch('/api' + path, options).catch(() => { throw apiError('We couldn’t reach CampusConnect. Check your internet connection and try again.', 'offline', 0); })
      .then((res) => res.json().catch(() => null).then((data) => {
        if (res.ok && data !== null) return data;
        const err = (data && data.error) || {};
        if (err.code === 'not_signed_in' && me) { // the session ended while the page was open
          me = null;
          location.href = 'login.html?next=' + enc(location.pathname.split('/').pop() + location.search);
        }
        throw apiError(err.message || 'Something went wrong on our side. Try again in a moment.', err.code || 'bad_response', res.status);
      }));
  }
  const get = (path) => request('GET', path);
  const post = (path, body) => request('POST', path, body === undefined ? {} : body);
  const patch = (path, body) => request('PATCH', path, body);
  const del = (path) => request('DELETE', path);

  /** { skills: ['React', 'Go'] } → "?skills=React&skills=Go" */
  function query(filters, keys) {
    const q = new URLSearchParams();
    keys.forEach((k) => { const v = (filters || {})[k]; [].concat(v == null || v === false || v === '' ? [] : v).forEach((x) => q.append(k, x)); });
    return q.toString() ? '?' + q : '';
  }
  const project = (id) => '/projects/' + enc(id);

  /**
   * Live messages while the page is in use: on.message(m) for each one, and
   * on.open() after every (re)connect, to fetch what was missed in between.
   * The stream closes in a background tab or after a few idle minutes, because
   * an open one uses up the server's monthly allowance. isLive() says whether
   * messages are arriving this way; when not, the page checks by itself.
   */
  function listen(on) {
    const IDLE = 3 * 60000, STALLED = 40000, RETRY = 30000;
    let source = null, heard = 0, used = Date.now(), waitUntil = 0;
    const wanted = () => !document.hidden && Date.now() - used < IDLE;
    const isLive = () => !!source && source.readyState === 1 && heard > 0 && Date.now() - heard < STALLED;
    function close() { if (source) source.close(); source = null; heard = 0; }
    function connect() {
      if (source || !wanted() || Date.now() < waitUntil) return;
      const started = Date.now();
      const s = source = new EventSource('/api/stream');
      s.addEventListener('ready', () => { heard = Date.now(); on.open(); });
      s.addEventListener('beat', () => { heard = Date.now(); });
      s.onmessage = (e) => { heard = used = Date.now(); on.message(JSON.parse(e.data)); };
      s.onerror = () => { if (s === source && s.readyState === 2) { close(); waitUntil = started + RETRY; } }; // refused; a dropped stream reconnects by itself
      s.started = started;
    }
    function active() { used = Date.now(); connect(); }
    ['pointerdown', 'keydown', 'focus'].forEach((t) => window.addEventListener(t, active));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) active(); });
    window.addEventListener('pagehide', close);
    window.addEventListener('pageshow', (e) => { if (e.persisted) active(); });
    setInterval(() => {
      if (source && (!wanted() || Date.now() - Math.max(heard, source.started) > STALLED)) close();
      connect();
    }, 5000);
    connect();
    return { isLive: isLive };
  }

  const api = {
    mode: 'server',

    /** Who is signed in, and their unread counts. Runs before the page is drawn. */
    load() { return get('/bootstrap').then((b) => { if (b.me) { setMe(b.me); Object.assign(counts, b.counts); } }); },

    auth: {
      currentUserId: () => (me ? me.id : null),
      currentUser: () => clone(me),
      login(email, password, remember, as) {
        // The public demo accounts never touch the shared database: they open the in-browser demo.
        if (DEMO_EMAILS.includes(String(email).trim().toLowerCase())) return demo.auth.login(email, password, true, as).then((s) => { CC.enterDemo(); return s; });
        return post('/auth/login', { email: email, password: password, remember: remember, as: as || 'student' }).then(setMe);
      },
      register(data) {
        const { name, studentId, email, password, university, department, academicYear, gender } = data;
        return post('/auth/register', { name, studentId, email, password, university, department, academicYear, gender }).then(setMe);
      },
      logout() { return post('/auth/logout').then(() => { me = null; return true; }); },
      requestPasswordReset(email) { return post('/auth/password-reset', { email: email }); },
      /** Emails a new admin a code, and answers with a ticket for confirmAdminCode. */
      adminSignUp(name, email, password) { return post('/auth/admin-signup', { name: name, email: email, password: password }); },
      /** Asks the CampusConnect team to approve them. Answers { status, ticket }, with a ticket for adminStatus while they wait. */
      confirmAdminCode(ticket, code) { return post('/auth/admin-signup/code', { ticket: ticket, code: code }); },
      /** Emails an admin a link to choose a new password. */
      requestAdminAccess(email) { return post('/auth/admin-access', { email: email }); },
      adminStatus(ticket) { return post('/auth/admin-access/status', { ticket: ticket }); },
      /** The next four take the token from an emailed link and work without being signed in. */
      resetPassword(token, next, as) { return post('/auth/password-reset/finish', { token: token, next: next, as: as }); },
      confirmEmail(token) { return post('/auth/confirm-email', { token: token }); },
      /** For the email to the site's inbox: who asks to be an admin, and the decision. */
      adminRequest(token) { return post('/auth/admin-request', { token: token }); },
      decideAdmin(token, approve) { return post('/auth/admin-request/decide', { token: token, approve: approve }); },
      sendConfirmation() { return post('/auth/confirm-email/send'); },
      changePassword(current, next) { return post('/auth/password', { current: current, next: next }); },
      previewByEmail(email) { return email === DEMO_EMAIL ? demo.auth.previewByEmail(email) : null; }
    },

    students: {
      list(f) { return get('/students' + query(f, ['q', 'skills', 'departments', 'categories', 'availability', 'excludeMe', 'sort'])).then((l) => { l.forEach(seeStudent); return l; }); },
      get(id) { return get('/students/' + enc(id)).then((s) => { if (me && s.id === me.id) setMe(s); return seeStudent(s); }); },
      getSync(id) { return clone(people.get(id)); },
      update(id, changes) { return patch('/students/' + enc(id), changes).then(setMe); },
      profileCompletion: demo.students.profileCompletion
    },

    projects: {
      list(f) { return get('/projects' + query(f, ['q', 'categories', 'types', 'skills', 'departments', 'paid', 'deadline', 'bookmarked', 'status', 'sort'])).then(seeProjects); },
      featured() { return get('/projects/featured').then(seeProjects); },
      get(id) { return get(project(id)).then(seeProject); },
      byOwner() { return get('/projects/mine').then(seeProjects); },
      forMember(userId) { return get('/students/' + enc(userId || me.id) + '/projects').then(seeProjects); },
      recommended(limit) { return get('/projects/recommended?limit=' + (limit || 4)).then(seeProjects); },
      bookmarks() { return get('/projects/bookmarks').then(seeProjects); },
      create(data) { return post('/projects', data).then(seeProject); },
      update(id, changes) { return patch(project(id), changes).then(seeProject); },
      remove(id) { return del(project(id)); },
      toggleBookmark(id, on) { return request(on ? 'PUT' : 'DELETE', project(id) + '/bookmark'); },
      matchScore: demo.projects.matchScore,
      removeMember(id, studentId) { return del(project(id) + '/members/' + enc(studentId)).then(seeProject); },
      assignRole(id, studentId, role) { return patch(project(id) + '/members/' + enc(studentId), { role: role }).then(seeProject); },
      invite(id, studentId, role, note) { return post(project(id) + '/invitations', { studentId: studentId, role: role, note: note || '' }); },
      toggleMilestone(id, index, done) { return patch(project(id) + '/milestones/' + index, { done: done }).then(seeProject); },
      addMilestone(id, title, date) { return post(project(id) + '/milestones', { title: title, date: date }).then(seeProject); },
      activity(id) { return get(project(id) + '/activity'); }
    },

    applications: {
      mine() { return get('/applications').then((l) => { l.forEach((a) => seeProject(a.project)); return l; }); },
      forProject(id) { return get(project(id) + '/applications').then((l) => { l.forEach((a) => seeStudent(a.applicant)); return l; }); },
      existing(id) { return clone(applied.get(id) || null); },
      create(data) {
        const { projectId, ...proposal } = data;
        return post(project(projectId) + '/applications', proposal).then((a) => { applied.set(projectId, a); return a; });
      },
      setStatus(id, status) { return patch('/applications/' + enc(id), { status: status }); },
      withdraw(id) { return patch('/applications/' + enc(id), { status: 'withdrawn' }).then((a) => { applied.delete(a.projectId); return a; }); }
    },

    notifications: {
      list() { return get('/notifications').then((l) => { notes = clone(l); countNotes(); return l; }); },
      unreadCount: () => counts.notifications,
      markRead(id, read) { return patch('/notifications/' + enc(id), { read: read !== false }).then((n) => { if (notes) notes = notes.map((x) => (x.id === id ? n : x)); countNotes(); return n; }); },
      markAllRead() { return post('/notifications/read-all').then(() => { if (notes) notes.forEach((n) => { n.read = true; }); counts.notifications = 0; return true; }); },
      remove(id) { return del('/notifications/' + enc(id)).then(() => { if (notes) notes = notes.filter((n) => n.id !== id); countNotes(); return true; }); },
      clear() { return del('/notifications').then(() => { notes = []; countNotes(); return true; }); }
    },

    messages: {
      conversations() {
        return get('/conversations').then((l) => { l.forEach((c) => seeStudent(c.partner)); counts.messages = l.reduce((n, c) => n + c.unread, 0); return l; });
      },
      unreadTotal: () => counts.messages,
      /** Opens a conversation and marks it read. */
      thread(id) { return get('/conversations/' + enc(id) + '/messages').then((l) => api.messages.markRead(id).then(() => l)); },
      /** Messages sent after `after`, with a few seconds of overlap because two can be saved out of order. The page skips ones it already shows. */
      since(id, after) { return get('/conversations/' + enc(id) + '/messages?after=' + enc(new Date(Math.max(0, new Date(after) - 10000)).toISOString())); },
      markRead(id) { return post('/conversations/' + enc(id) + '/read').then((c) => { Object.assign(counts, c); return true; }); },
      listen: listen,
      send(id, content) { return post('/conversations/' + enc(id) + '/messages', { content: content }); }
    },

    settings: {
      defaults: demo.settings.defaults,
      get() { return get('/settings'); },
      save(changes) { return patch('/settings', changes); }
    },

    /** Admin panel. The lists take { q, status, page } and answer { items, total, page, pages }. */
    admin: {
      updateProfile(changes) { return patch('/admin/me', changes).then(setMe); },
      overview() { return get('/admin/overview'); },
      students(f) { return get('/admin/students' + query(f, ['q', 'status', 'page'])); },
      projects(f) { return get('/admin/projects' + query(f, ['q', 'status', 'page'])); },
      log(f) { return get('/admin/log' + query(f, ['page'])); },
      banStudent(id, reason) { return post('/admin/students/' + enc(id) + '/ban', { reason: reason }); },
      unbanStudent(id) { return del('/admin/students/' + enc(id) + '/ban'); },
      deleteStudent(id) { return del('/admin/students/' + enc(id)); },
      confirmEmail(id) { return post('/admin/students/' + enc(id) + '/confirm-email'); },
      sendPasswordLink(id) { return post('/admin/students/' + enc(id) + '/password-link'); },
      banProject(id, reason) { return post('/admin/projects/' + enc(id) + '/ban', { reason: reason }); },
      unbanProject(id) { return del('/admin/projects/' + enc(id) + '/ban'); },
      deleteProject(id) { return del('/admin/projects/' + enc(id)); },
      setFeatured(id, on) { return patch('/admin/projects/' + enc(id), { featured: on }); },
      recordCounts() { return get('/admin/records'); },
      records(kind, f) { return get('/admin/records/' + enc(kind) + query(f, ['q', 'page'])); },
      deleteRecords(kind, ids) { return post('/admin/records/' + enc(kind) + '/delete', { ids: ids }); },
      clearRecords(kind, phrase) { return post('/admin/records/' + enc(kind) + '/delete', { all: true, confirm: phrase }); }
    },

    platform: { stats() { return get('/stats'); } }
  };

  CC.serverApi = api;
})(window.CC = window.CC || {});
