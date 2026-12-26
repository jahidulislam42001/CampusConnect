/**
 * CC.demoApi — the in-browser demo: sample data kept in localStorage.
 *
 * Pages only talk to CC.api, which is either this object or CC.serverApi
 * (server-api.js, same methods over HTTP). connect.js picks one. When you add
 * a method here, add it there too; test/frontend.test.js compares the two.
 *
 * SIMULATED: authentication, password reset, notifications to other users,
 * message replies. None of these leave the browser.
 */
(function (CC) {
  'use strict';
  const S = CC.store;
  const U = CC.utils;

  const ADMIN_EMAIL = 'admin.demo@campusconnect.example'; // opens the admin dashboard on the sample data
  const ADMIN = { id: 'adm-demo', name: 'Demo Admin', email: ADMIN_EMAIL, admin: true, avatar: null, skills: [], links: {}, jobTitle: 'Community manager', phone: '', university: '', department: '', bio: 'Looks after the sample students and projects.', about: '' };
  const admin = () => Object.assign({}, ADMIN, S.get('adminProfile'));
  const LATENCY = 260;
  const delay = (value, ms) => new Promise((resolve) => setTimeout(() => resolve(clone(value)), ms == null ? LATENCY : ms));
  const fail = (message, ms) => new Promise((_, reject) => setTimeout(() => reject(new Error(message)), ms == null ? LATENCY : ms));
  const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
  const norm = (s) => String(s || '').toLowerCase().trim();

  function meId() { const s = S.getSession(); return s ? (s.admin ? ADMIN.id : s.userId) : null; }
  function requireMe() { const id = meId(); if (!id) throw new Error('Not signed in'); return id; }
  function students() { return S.get('students'); }
  function findStudent(id) { return students().find((s) => s.id === id); }
  function projects() { return S.get('projects'); }
  function findProject(id) { return projects().find((p) => p.id === id); }
  function amAdmin() { const s = S.getSession(); return !!s && !!s.admin; }
  /** Projects other students may see: not banned, and neither is their owner. */
  function listed(p) { const o = findStudent(p.ownerId); return !p.banned && !(o && o.banned); }
  function publicStudent(s) { if (!s) return s; const c = Object.assign({}, s); delete c.password; return c; }

  function pushNotification(n) {
    const list = S.get('notifications');
    list.unshift(Object.assign({ id: U.uid('n'), read: false, createdAt: new Date().toISOString() }, n));
    S.set('notifications', list);
  }
  function logActivity(projectId, text, actorId) {
    const list = S.get('teamActivity');
    list.unshift({ id: U.uid('ta'), projectId: projectId, actorId: actorId || meId(), text: text, createdAt: new Date().toISOString() });
    S.set('teamActivity', list);
  }

  function applicantCount(projectId) {
    const base = (U.hash(projectId) % 9) + 2; // background interest from students not in the sample set
    return base + S.get('applications').filter((a) => a.projectId === projectId && a.status !== 'withdrawn').length;
  }

  /** Share of a project's required skills the student has, 0–100. */
  function matchScore(project, student) {
    if (!student || !project.requiredSkills.length) return 0;
    const mine = student.skills.map(norm);
    const hit = project.requiredSkills.filter((s) => mine.includes(norm(s))).length;
    return Math.round((hit / project.requiredSkills.length) * 100);
  }

  function decorateProject(p) {
    const owner = findStudent(p.ownerId);
    const me = findStudent(meId());
    const bookmarks = (S.get('bookmarks')[meId()] || []);
    const filled = p.teamMembers.filter((m) => !m.isLeader).length;
    const seats = p.requiredRoles.reduce((n, r) => n + Number(r.count || 0), 0);
    return Object.assign({}, p, {
      owner: owner ? { id: owner.id, name: owner.name, department: owner.department, university: owner.university, avatar: owner.avatar, gender: owner.gender } : null,
      applicants: applicantCount(p.id),
      seatsTotal: Math.max(seats, filled),
      seatsFilled: filled,
      match: me ? matchScore(p, me) : null,
      bookmarked: bookmarks.includes(p.id)
    });
  }

  /* ---- Admin panel, on the sample data ---- */
  function adminPage(list, f, view) {
    if (!amAdmin()) return fail('Only admins can do this.');
    const size = 20, pages = Math.max(1, Math.ceil(list.length / size)), n = Math.min(Math.max(1, Number(f.page) || 1), pages);
    return delay({ items: list.slice((n - 1) * size, n * size).map(view), total: list.length, page: n, pages: pages });
  }
  /** Finds the record, lets `change` edit it, saves the collection and writes the log. */
  function adminChange(key, id, action, change, reason) {
    if (!amAdmin()) return fail('Only admins can do this.');
    const list = S.get(key), x = list.find((r) => r.id === id);
    if (!x) return fail('This no longer exists.');
    change(x);
    if (action !== 'delete') S.set(key, list); // deleting saves the shorter list itself
    const log = S.get('adminLog');
    log.unshift({ id: U.uid('log'), adminId: meId(), adminName: api.auth.currentUser().name, action: action, targetType: key === 'students' ? 'student' : 'project', targetId: id, targetName: x.name || x.title, reason: reason || '', createdAt: new Date().toISOString() });
    S.set('adminLog', log);
    return delay(true);
  }

  function dropProjects(ids) {
    S.set('projects', projects().filter((p) => !ids.includes(p.id)));
    ['applications', 'teamActivity'].forEach((key) => S.set(key, S.get(key).filter((x) => !ids.includes(x.projectId))));
  }
  function dropStudents(ids) {
    dropProjects(projects().filter((p) => ids.includes(p.ownerId)).map((p) => p.id));
    S.set('projects', projects().map((p) => Object.assign(p, { teamMembers: p.teamMembers.filter((m) => !ids.includes(m.studentId)) })));
    S.set('applications', S.get('applications').filter((a) => !ids.includes(a.applicantId)));
    S.set('messages', S.get('messages').filter((m) => !ids.includes(m.senderId) && !ids.includes(m.receiverId)));
    S.set('notifications', S.get('notifications').filter((n) => !ids.includes(n.userId)));
    S.set('teamActivity', S.get('teamActivity').filter((a) => !ids.includes(a.actorId)));
    S.set('students', students().filter((s) => !ids.includes(s.id)));
  }

  /* The database view: kind -> where the demo keeps it and what it is called. The demo has no photos, sign-ins or emailed links. */
  const RECORDS = {
    students: ['students', 'student'], projects: ['projects', 'project'], applications: ['applications', 'application'], messages: ['messages', 'message'], notifications: ['notifications', 'notification'],
    activity: ['teamActivity', 'team update'], photos: [null, 'photo'], admins: [null, 'admin account'], 'sign-ins': [null, 'sign-in'], links: [null, 'emailed link'], log: ['adminLog', 'log entry', 'log entries']
  };
  const newestFirst = (a, b) => String(b.createdAt || b.timestamp || '').localeCompare(String(a.createdAt || a.timestamp || ''));
  /** Like the server: what is private is taken out and only named in `hidden`. */
  function records(kind) {
    if (kind === 'admins') { const { admin: isAdmin, skills, ...own } = admin(); return [Object.assign(own, { status: 'approved', createdAt: U.daysFromNow(-30), hidden: ['password'], kept: 'This is your own account.' })]; }
    if (!RECORDS[kind][0]) return [];
    return S.get(RECORDS[kind][0]).map((x) => {
      const r = Object.assign({}, x, { hidden: [], kept: '' });
      const hide = (keys) => { keys.forEach((k) => delete r[k]); r.hidden = keys; };
      if (r.banned) { r.bannedAt = r.banned.at; r.banReason = r.banned.reason; } delete r.banned;
      if (kind === 'students') { hide(['password']); r.createdAt = r.createdAt || U.daysFromNow(-90); }
      if (kind === 'messages') hide(['content']);
      if (kind === 'projects' && r.status === 'draft' && !r.bannedAt) hide(Object.keys(x).filter((k) => !['id', 'ownerId', 'status', 'createdAt', 'teamMembers', 'featured', 'banned'].includes(k)));
      return r;
    }).sort(newestFirst);
  }
  function dropRecords(kind, ids, all) {
    if (!amAdmin()) return fail('Only admins can do this.');
    if (!ids.length) return fail('There is nothing to delete.');
    const [key, one, many] = RECORDS[kind];
    if (kind === 'students') dropStudents(ids); else if (kind === 'projects') dropProjects(ids); else S.set(key, S.get(key).filter((x) => !ids.includes(x.id)));
    const log = S.get('adminLog');
    log.unshift({ id: U.uid('log'), adminId: meId(), adminName: api.auth.currentUser().name, action: 'delete', targetType: 'data', targetId: kind, targetName: (all ? 'all ' : '') + U.plural(ids.length, one, many), reason: '', createdAt: new Date().toISOString() });
    S.set('adminLog', log);
    return delay({ deleted: ids.length });
  }

  const api = {
    mode: 'demo',

    /* ------------------------------------------------------------------ AUTH  */
    auth: {
      currentUserId: meId,
      /** Log in with this address to try the admin panel on the sample data. */
      ADMIN_EMAIL: ADMIN_EMAIL,
      currentUser() { return amAdmin() ? admin() : publicStudent(findStudent(meId())) || null; },
      /** The sample student shown on the log-in card while their email is typed. */
      previewByEmail(email) { return clone(publicStudent(students().find((s) => norm(s.email) === norm(email)))) || null; },
      /** Keeps the signed-in student's "last active" fresh. */
      touch() { const list = students(); const s = list.find((x) => x.id === meId()); if (s) { s.lastActive = new Date().toISOString(); S.set('students', list); } },

      login(email, password, remember, as) {
        if (as === 'admin') {
          if (norm(email) !== ADMIN_EMAIL || password !== 'campus123') return fail('That email and password don’t match an admin account. If you’re a student, choose “As student”.', 700);
          S.setSession({ userId: ADMIN.id, at: Date.now(), admin: true }, remember);
          return delay(admin(), 700);
        }
        const user = students().find((s) => norm(s.email) === norm(email));
        if (!user || user.password !== password) return fail('That email and password don’t match an account. Check both and try again.', 700);
        if (user.banned) return fail('This account was banned by an admin. Reason: ' + user.banned.reason, 700);
        S.setSession({ userId: user.id, at: Date.now() }, remember);
        return delay(publicStudent(user), 700);
      },

      register(data) {
        const list = students();
        if (list.some((s) => norm(s.email) === norm(data.email))) return fail('An account with this email already exists. Log in instead.', 700);
        if (list.some((s) => norm(s.studentId) === norm(data.studentId) && s.university === data.university)) return fail('This student ID is already registered at ' + data.university + '.', 700);
        const user = {
          id: U.uid('stu'), name: data.name.trim(), studentId: data.studentId.trim(), email: data.email.trim(), password: data.password,
          university: data.university, department: data.department, academicYear: data.academicYear, gender: data.gender,
          bio: '', about: '', skills: [], interests: [], availability: 'available', links: {},
          completedProjects: 0, experienceScore: 0, lastActive: new Date().toISOString(), avatar: null,
          portfolio: [], experience: [], achievements: [], collaborations: []
        };
        list.push(user); S.set('students', list);
        S.setSession({ userId: user.id, at: Date.now() }, true);
        pushNotification({ userId: user.id, type: 'profile', title: 'Welcome to CampusConnect', description: 'Add your skills so the right projects can find you.', link: 'profile.html?edit=1' });
        return delay(publicStudent(user), 900);
      },

      logout() { S.clearSession(); return delay(true, 150); },

      requestPasswordReset(email) {
        // SIMULATED: always "sends" so the UI can show the confirmation state
        return delay({ email: email }, 900);
      },

      adminSignUp() { return fail('Admin sign-up needs the real site. To look around, log in with the demo admin account.', 700); },
      requestAdminAccess() { return fail('Admin sign-up needs the real site. To look around, log in with the demo admin account.', 700); },

      changePassword(current, next) {
        if (amAdmin()) return fail('The demo admin’s password can’t be changed.');
        const list = students(); const me = list.find((s) => s.id === requireMe());
        if (me.password !== current) return fail('Your current password is incorrect.');
        me.password = next; S.set('students', list);
        return delay(true);
      }
    },

    /* -------------------------------------------------------------- STUDENTS  */
    students: {
      list(f) {
        f = f || {};
        let list = students().filter((s) => !s.banned).map(publicStudent);
        const q = norm(f.q);
        if (q) list = list.filter((s) => [s.name, s.department, s.university, s.bio].concat(s.skills).some((v) => norm(v).includes(q)));
        if (f.skills && f.skills.length) list = list.filter((s) => f.skills.every((k) => s.skills.map(norm).includes(norm(k))));
        if (f.departments && f.departments.length) list = list.filter((s) => f.departments.includes(s.department));
        if (f.categories && f.categories.length) list = list.filter((s) => s.interests.some((i) => f.categories.includes(i)));
        if (f.availability && f.availability.length) list = list.filter((s) => f.availability.includes(s.availability));
        if (f.excludeMe) list = list.filter((s) => s.id !== meId());
        const sorters = {
          experienced: (a, b) => b.experienceScore - a.experienceScore,
          projects: (a, b) => b.completedProjects - a.completedProjects,
          recent: (a, b) => new Date(b.lastActive) - new Date(a.lastActive)
        };
        list.sort(sorters[f.sort] || sorters.recent);
        return delay(list);
      },
      get(id) {
        const s = findStudent(id); if (!s || (s.banned && !amAdmin())) return fail('Student not found');
        const st = S.get('settings')[id] || {}; const mine = id === meId();
        const hidden = mine ? null : st.profileVisibility === 'private' ? 'private' : st.profileVisibility === 'students' && !meId() ? 'students' : null;
        return delay(Object.assign(publicStudent(s), { profileHidden: hidden, portfolioHidden: !mine && st.portfolioVisibility === 'private' }));
      },
      getSync(id) { return clone(publicStudent(findStudent(id))); },
      update(id, patch) {
        const list = students(); const s = list.find((x) => x.id === id);
        if (!s) return fail('Student not found');
        if (id !== meId()) return fail('You can only edit your own profile.');
        if (patch.email && list.some((x) => x.id !== id && norm(x.email) === norm(patch.email))) return fail('An account with this email already exists.');
        Object.assign(s, patch); S.set('students', list);
        return delay(publicStudent(s));
      },
      profileCompletion(student) {
        const checks = [
          { done: !!student.avatar, label: 'Add a profile photo', field: 'photo' },
          { done: (student.bio || '').length > 20, label: 'Write a one-line introduction', field: 'bio' },
          { done: (student.about || '').length > 80, label: 'Tell people more in your About section', field: 'about' },
          { done: student.skills.length >= 5, label: 'Add at least five skills', field: 'skills' },
          { done: student.portfolio.length >= 1, label: 'Add a portfolio project', field: 'portfolio' },
          { done: Object.values(student.links || {}).filter(Boolean).length >= 2, label: 'Link GitHub, LinkedIn or a website', field: 'links' },
          { done: student.experience.length >= 1, label: 'Add experience', field: 'experience' }
        ];
        const pct = Math.round((checks.filter((c) => c.done).length / checks.length) * 100);
        return { percent: pct, missing: checks.filter((c) => !c.done) };
      }
    },

    /* -------------------------------------------------------------- PROJECTS  */
    projects: {
      list(f) {
        f = f || {};
        let list = projects().filter((p) => p.status === (f.status || 'active') && listed(p)).map(decorateProject);
        const q = norm(f.q);
        if (q) list = list.filter((p) => [p.title, p.summary, p.description, p.owner && p.owner.name].concat(p.requiredSkills).some((v) => norm(v).includes(q)));
        if (f.categories && f.categories.length) list = list.filter((p) => f.categories.includes(p.category));
        if (f.types && f.types.length) list = list.filter((p) => f.types.includes(p.projectType));
        if (f.skills && f.skills.length) list = list.filter((p) => f.skills.some((k) => p.requiredSkills.map(norm).includes(norm(k))));
        if (f.paid === 'paid') list = list.filter((p) => p.budget && p.budget.amount);
        if (f.paid === 'unpaid') list = list.filter((p) => !p.budget || !p.budget.amount);
        if (f.deadline && f.deadline !== 'any') list = list.filter((p) => { const n = U.daysUntil(p.deadline); return n >= 0 && n <= Number(f.deadline); });
        if (f.departments && f.departments.length) list = list.filter((p) => p.owner && f.departments.includes(p.owner.department));
        if (f.bookmarked) list = list.filter((p) => p.bookmarked);
        const sorters = {
          newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
          deadline: (a, b) => new Date(a.deadline) - new Date(b.deadline),
          applicants: (a, b) => a.applicants - b.applicants,
          budget: (a, b) => ((b.budget && b.budget.amount) || 0) - ((a.budget && a.budget.amount) || 0),
          match: (a, b) => (b.match || 0) - (a.match || 0)
        };
        list.sort(sorters[f.sort] || sorters.newest);
        return delay(list);
      },
      featured() { return delay(projects().filter((p) => p.featured && p.status === 'active' && listed(p)).map(decorateProject)); },
      get(id) { const p = findProject(id); return p && (listed(p) || p.ownerId === meId() || amAdmin()) ? delay(decorateProject(p)) : fail('This project doesn’t exist or was removed.'); },
      byOwner(userId) { return delay(projects().filter((p) => p.ownerId === (userId || meId())).map(decorateProject)); },
      forMember(userId) { const id = userId || meId(); return delay(projects().filter((p) => p.teamMembers.some((m) => m.studentId === id) && p.status !== 'draft' && listed(p)).map(decorateProject)); },
      recommended(limit) {
        const id = meId();
        const list = projects().filter((p) => p.status === 'active' && listed(p) && p.ownerId !== id && !p.teamMembers.some((m) => m.studentId === id)).map(decorateProject);
        list.sort((a, b) => b.match - a.match || new Date(a.deadline) - new Date(b.deadline));
        return delay(list.slice(0, limit || 4));
      },
      create(data) {
        const id = requireMe();
        const list = projects();
        const p = Object.assign({
          id: U.uid('p'), ownerId: id, createdAt: new Date().toISOString(), featured: false, milestones: [],
          teamMembers: [{ studentId: id, role: 'Project lead', isLeader: true }]
        }, data);
        list.unshift(p); S.set('projects', list);
        return delay(decorateProject(p), 700);
      },
      update(pid, patch) {
        const list = projects(); const p = list.find((x) => x.id === pid);
        if (!p) return fail('Project not found');
        if (p.ownerId !== meId()) return fail('Only the project owner can change this project.');
        if (p.banned) return fail('An admin banned this project, so it can’t be changed. You can still delete it.');
        Object.assign(p, patch); S.set('projects', list);
        if (patch.status) logActivity(pid, 'changed the status to ' + patch.status);
        return delay(decorateProject(p));
      },
      remove(pid) {
        const p = findProject(pid);
        if (!p || p.ownerId !== meId()) return fail('Only the project owner can delete this project.');
        S.set('projects', projects().filter((x) => x.id !== pid));
        S.set('applications', S.get('applications').filter((a) => a.projectId !== pid));
        return delay(true, 500);
      },
      toggleBookmark(pid, on) {
        const id = requireMe(); const all = S.get('bookmarks'); const list = all[id] || [];
        all[id] = list.filter((x) => x !== pid).concat(on ? pid : []);
        S.set('bookmarks', all);
        return delay(on, 120);
      },
      bookmarks() { const ids = (S.get('bookmarks')[meId()] || []); return delay(projects().filter((p) => ids.includes(p.id) && listed(p)).map(decorateProject)); },
      matchScore: matchScore,

      /* ---- Team management ---- */
      removeMember(pid, studentId) {
        const list = projects(); const p = list.find((x) => x.id === pid);
        if (p.ownerId !== meId()) return fail('Only the team leader can remove members.');
        p.teamMembers = p.teamMembers.filter((m) => m.studentId !== studentId); S.set('projects', list);
        logActivity(pid, 'removed ' + findStudent(studentId).name + ' from the team');
        return delay(decorateProject(p));
      },
      assignRole(pid, studentId, role) {
        const list = projects(); const p = list.find((x) => x.id === pid);
        const m = p.teamMembers.find((x) => x.studentId === studentId); m.role = role; S.set('projects', list);
        logActivity(pid, 'assigned ' + findStudent(studentId).name + ' the role ' + role);
        return delay(decorateProject(p));
      },
      invite(pid, studentId, role, note) {
        const p = findProject(pid); const me = findStudent(meId());
        // SIMULATED: the invitee would receive this notification on their own account
        pushNotification({ userId: studentId, type: 'invitation', title: 'Team invitation', description: me.name + ' invited you to join ' + p.title + ' as ' + role + '.' + (note ? ' “' + note + '”' : ''), link: 'project.html?id=' + pid });
        logActivity(pid, 'invited ' + findStudent(studentId).name + ' to join as ' + role);
        return delay(true, 500);
      },
      toggleMilestone(pid, index, done) {
        const list = projects(); const p = list.find((x) => x.id === pid);
        p.milestones[index].done = done; S.set('projects', list);
        if (p.milestones[index].done) logActivity(pid, 'marked “' + p.milestones[index].title + '” as done');
        return delay(decorateProject(p), 120);
      },
      addMilestone(pid, title, date) {
        const list = projects(); const p = list.find((x) => x.id === pid);
        p.milestones.push({ title: title, date: date, done: false });
        p.milestones.sort((a, b) => new Date(a.date) - new Date(b.date));
        S.set('projects', list);
        logActivity(pid, 'added the milestone “' + title + '”');
        return delay(decorateProject(p));
      },
      activity(pid) { return delay(S.get('teamActivity').filter((a) => a.projectId === pid).map((a) => Object.assign({}, a, { actor: publicStudent(findStudent(a.actorId)) }))); }
    },

    /* ---------------------------------------------------------- APPLICATIONS  */
    applications: {
      mine() {
        const id = meId();
        return delay(S.get('applications').filter((a) => a.applicantId === id).map((a) => {
          const p = findProject(a.projectId);
          return Object.assign({}, a, { project: p ? decorateProject(p) : null });
        }).filter((a) => a.project).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
      },
      forProject(pid) {
        return delay(S.get('applications').filter((a) => a.projectId === pid && a.status !== 'withdrawn').map((a) => Object.assign({}, a, { applicant: publicStudent(findStudent(a.applicantId)) }))
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
      },
      existing(pid) { return clone(S.get('applications').find((a) => a.projectId === pid && a.applicantId === meId() && a.status !== 'withdrawn') || null); },
      create(data) {
        const id = requireMe();
        const p = findProject(data.projectId);
        if (api.applications.existing(data.projectId)) return fail('You have already applied to this project.');
        const list = S.get('applications');
        const app = Object.assign({ id: U.uid('a'), applicantId: id, status: 'pending', createdAt: new Date().toISOString() }, data);
        list.unshift(app); S.set('applications', list);
        // SIMULATED: notify the project owner
        pushNotification({ userId: p.ownerId, type: 'application', title: 'New application on ' + p.title, description: findStudent(id).name + ' applied as ' + data.role + '.', link: 'my-projects.html?project=' + p.id });
        return delay(app, 800);
      },
      setStatus(appId, status) {
        const list = S.get('applications'); const a = list.find((x) => x.id === appId);
        const p = findProject(a.projectId);
        if (p.ownerId !== meId()) return fail('Only the project owner can review applications.');
        a.status = status; S.set('applications', list);
        if (status === 'accepted') {
          const projs = projects(); const pp = projs.find((x) => x.id === p.id);
          if (!pp.teamMembers.some((m) => m.studentId === a.applicantId)) pp.teamMembers.push({ studentId: a.applicantId, role: a.role, isLeader: false });
          S.set('projects', projs);
          logActivity(p.id, 'accepted ' + findStudent(a.applicantId).name + ' as ' + a.role);
        }
        pushNotification({ userId: a.applicantId, type: status, title: status === 'accepted' ? 'Proposal accepted' : 'Proposal not selected', description: p.title, link: 'applications.html' });
        return delay(a);
      },
      withdraw(appId) {
        const list = S.get('applications'); const a = list.find((x) => x.id === appId && x.applicantId === meId());
        if (!a) return fail('Application not found');
        a.status = 'withdrawn'; S.set('applications', list);
        return delay(a);
      }
    },

    /* ---------------------------------------------------------- NOTIFICATIONS  */
    notifications: {
      list() { return delay(S.get('notifications').filter((n) => n.userId === meId()).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))); },
      unreadCount() { return S.get('notifications').filter((n) => n.userId === meId() && !n.read).length; },
      markRead(id, read) { const list = S.get('notifications'); const n = list.find((x) => x.id === id); if (n) n.read = read !== false; S.set('notifications', list); return delay(n, 80); },
      markAllRead() { const list = S.get('notifications'); list.forEach((n) => { if (n.userId === meId()) n.read = true; }); S.set('notifications', list); return delay(true, 150); },
      remove(id) { S.set('notifications', S.get('notifications').filter((n) => n.id !== id)); return delay(true, 80); },
      clear() { S.set('notifications', S.get('notifications').filter((n) => n.userId !== meId())); return delay(true, 200); }
    },

    /* --------------------------------------------------------------- MESSAGES  */
    messages: {
      readMarks() {
        const all = S.get('settings'); const id = meId();
        if (!all['msgRead:' + id]) { all['msgRead:' + id] = { 'stu-02': U.minutesAgo(60 * 24), 'stu-08': new Date().toISOString() }; S.set('settings', all); }
        return all['msgRead:' + id];
      },
      conversations() {
        const id = meId(); const marks = api.messages.readMarks();
        const map = {};
        S.get('messages').forEach((m) => {
          if (m.senderId !== id && m.receiverId !== id) return;
          const partner = m.senderId === id ? m.receiverId : m.senderId;
          (map[partner] = map[partner] || []).push(m);
        });
        const list = Object.keys(map).map((pid) => {
          const msgs = map[pid].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
          const last = msgs[msgs.length - 1];
          const unread = msgs.filter((m) => m.senderId === pid && (!marks[pid] || new Date(m.timestamp) > new Date(marks[pid]))).length;
          return { partner: publicStudent(findStudent(pid)), last: last, unread: unread };
        }).filter((c) => c.partner);
        list.sort((a, b) => new Date(b.last.timestamp) - new Date(a.last.timestamp));
        return delay(list, 180);
      },
      unreadTotal() {
        const id = meId(); if (!id) return 0; const marks = api.messages.readMarks();
        return S.get('messages').filter((m) => m.receiverId === id && (!marks[m.senderId] || new Date(m.timestamp) > new Date(marks[m.senderId]))).length;
      },
      thread(partnerId) {
        const id = meId();
        const all = S.get('settings'); const marks = api.messages.readMarks(); marks[partnerId] = new Date().toISOString();
        all['msgRead:' + id] = marks; S.set('settings', all);
        return delay(S.get('messages').filter((m) => (m.senderId === id && m.receiverId === partnerId) || (m.senderId === partnerId && m.receiverId === id))
          .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp)), 150);
      },
      send(partnerId, content) {
        const msg = { id: U.uid('m'), senderId: requireMe(), receiverId: partnerId, content: content, timestamp: new Date().toISOString() };
        const list = S.get('messages'); list.push(msg); S.set('messages', list);
        return delay(msg, 120);
      },
      /** The page checks for new messages with these on the server; here every reply arrives through simulateReply. */
      since() { return delay([], 0); },
      markRead() { return delay(true, 0); },
      /** SIMULATED: a canned reply so the conversation feels alive in the demo. */
      simulateReply(partnerId) {
        const replies = ['Sounds good, let’s do that.', 'Thanks! I’ll take a look tonight.', 'Works for me. Same time next week?', 'Got it 👍', 'Can you share the link to the doc?'];
        const msg = { id: U.uid('m'), senderId: partnerId, receiverId: meId(), content: replies[U.hash(partnerId + Date.now()) % replies.length], timestamp: new Date().toISOString() };
        const list = S.get('messages'); list.push(msg); S.set('messages', list);
        const all = S.get('settings'); const marks = api.messages.readMarks(); marks[partnerId] = msg.timestamp; all['msgRead:' + meId()] = marks; S.set('settings', all);
        return delay(msg, 1800);
      }
    },

    /* --------------------------------------------------------------- SETTINGS  */
    settings: {
      defaults: { profileVisibility: 'public', portfolioVisibility: 'public', notifyApplications: true, notifyProjects: true, notifyInvites: true, notifyMessages: true, emailDigest: false },
      get() { const all = S.get('settings'); return delay(Object.assign({}, api.settings.defaults, all[meId()] || {}), 120); },
      save(patch) { const all = S.get('settings'); all[meId()] = Object.assign({}, all[meId()] || {}, patch); S.set('settings', all); return delay(all[meId()], 400); }
    },

    /* ----------------------------------------------------------------- ADMIN  */
    admin: {
      updateProfile(changes) { S.set('adminProfile', Object.assign(S.get('adminProfile'), changes)); return delay(admin()); },
      overview() {
        const st = students(), ps = projects(), week = Date.now() - 7 * 86400000;
        return delay({
          students: st.length, newStudents: st.filter((s) => new Date(s.createdAt || 0) > week).length, bannedStudents: st.filter((s) => s.banned).length, unconfirmed: 0, sampleStudents: 0,
          activeProjects: ps.filter((p) => p.status === 'active' && !p.banned).length, completedProjects: ps.filter((p) => p.status === 'completed' && !p.banned).length,
          newProjects: ps.filter((p) => p.status !== 'draft' && new Date(p.createdAt) > week).length, bannedProjects: ps.filter((p) => p.banned).length,
          pendingApplications: S.get('applications').filter((a) => a.status === 'pending').length
        });
      },
      students(f) {
        const q = norm(f.q);
        const list = students().filter((s) => (!q || s.id === f.q || [s.name, s.email, s.studentId, s.university, s.department].some((v) => norm(v).includes(q))) && (f.status !== 'banned' || s.banned) && !['unconfirmed', 'sample'].includes(f.status));
        return adminPage(list, f, (s) => ({
          id: s.id, name: s.name, email: s.email, studentId: s.studentId, university: s.university, avatar: s.avatar, gender: s.gender, availability: s.availability, lastActive: s.lastActive,
          createdAt: s.createdAt || U.daysFromNow(-90), emailConfirmed: true, sample: false, banned: s.banned || null, projects: projects().filter((p) => p.ownerId === s.id && p.status !== 'draft').length
        }));
      },
      projects(f) {
        const q = norm(f.q);
        const list = projects().map(decorateProject).filter((p) => (p.status !== 'draft' || p.banned) && (!q || p.id === f.q || p.ownerId === f.q || [p.title, p.summary, p.description, p.owner && p.owner.name].some((v) => norm(v).includes(q))) &&
          (f.status === 'banned' ? p.banned : f.status === 'featured' ? p.featured : f.status === 'active' || f.status === 'completed' ? p.status === f.status && !p.banned : f.status !== 'sample'));
        list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        return adminPage(list, f, (p) => Object.assign({}, p, { applicants: S.get('applications').filter((a) => a.projectId === p.id && a.status !== 'withdrawn').length, members: p.teamMembers.length, banned: p.banned || null, ownerBanned: !!(findStudent(p.ownerId) || {}).banned }));
      },
      log(f) { return adminPage(S.get('adminLog'), f, (l) => l); },
      banStudent(id, reason) { return adminChange('students', id, 'ban', (s) => { s.banned = { at: new Date().toISOString(), reason: reason }; }, reason); },
      unbanStudent(id) { return adminChange('students', id, 'unban', (s) => { s.banned = null; }); },
      deleteStudent(id) { return adminChange('students', id, 'delete', () => dropStudents([id])); },
      confirmEmail() { return fail('Emails are already confirmed in the demo.'); },
      sendPasswordLink(id) { return adminChange('students', id, 'password-link', () => {}); }, // SIMULATED: no email is sent
      banProject(id, reason) {
        return adminChange('projects', id, 'ban', (p) => {
          p.banned = { at: new Date().toISOString(), reason: reason }; p.featured = false;
          pushNotification({ userId: p.ownerId, type: 'admin', title: 'Your project was banned by an admin', description: p.title + ' is hidden from other students. Reason: ' + reason, link: 'project.html?id=' + p.id });
        }, reason);
      },
      unbanProject(id) { return adminChange('projects', id, 'unban', (p) => { p.banned = null; pushNotification({ userId: p.ownerId, type: 'admin', title: 'Your project is back', description: p.title + ' is visible again.', link: 'project.html?id=' + p.id }); }); },
      deleteProject(id) {
        return adminChange('projects', id, 'delete', (p) => {
          dropProjects([id]);
          pushNotification({ userId: p.ownerId, type: 'admin', title: 'Your project was deleted by an admin', description: p.title + ' and its applications were removed.', link: 'my-projects.html' });
        });
      },
      setFeatured(id, on) { return adminChange('projects', id, on ? 'feature' : 'unfeature', (p) => { p.featured = on; }); },
      recordCounts() { return amAdmin() ? delay(Object.fromEntries(Object.keys(RECORDS).map((k) => [k, records(k).length]))) : fail('Only admins can do this.'); },
      records(kind, f) {
        const q = norm(f.q), names = {};
        students().forEach((s) => { names[s.id] = s.name; }); projects().forEach((p) => { names[p.id] = p.status === 'draft' && !p.banned ? 'A private draft' : p.title; }); names[ADMIN.id] = admin().name;
        const text = (r) => Object.keys(r).filter((k) => !['hidden', 'kept'].includes(k)).map((k) => names[r[k]] || (typeof r[k] === 'string' ? r[k] : '')).join(' ');
        return adminPage(records(kind).filter((r) => !q || norm(text(r)).includes(q)), f, (r) => r).then((r) => Object.assign(r, { names: names }));
      },
      deleteRecords(kind, ids) { return dropRecords(kind, ids.filter((id) => records(kind).some((r) => r.id === id && !r.kept))); },
      clearRecords(kind) { return dropRecords(kind, records(kind).filter((r) => !r.kept).map((r) => r.id), true); }
    },

    /* ------------------------------------------------------------- PLATFORM
       Sample figures for the landing page — clearly labelled as such in the UI. */
    platform: {
      stats() {
        const categories = {}; projects().filter((p) => p.status === 'active').forEach((p) => { categories[p.category] = (categories[p.category] || 0) + 1; });
        return delay({ students: 4820, projects: 1265, collaborations: 742, categories: categories }, 0);
      }
    }
  };

  CC.demoApi = api;
})(window.CC = window.CC || {});
