/**
 * Admin dashboard: figures, newest students and projects; students (ban, delete, confirm email, password link),
 * projects (ban, delete, feature), the database (admin-database.js) and a log of what admins did.
 * The server checks every request again; this page only decides what to show.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  const D = CC.data;
  const ui = CC.ui;
  CC.pages = CC.pages || {};

  /** Each section has its own link in the admin sidebar: [title, introduction]. */
  const SECTIONS = {
    overview: ['Admin dashboard', 'What is happening on CampusConnect, and what needs your attention.'],
    students: ['Students', 'Search every account. Ban, delete or help the student behind it.'],
    projects: ['Projects', 'Every posted project. Ban or delete what doesn’t belong here, and feature the best ones.'],
    database: ['Database', 'Everything stored on the site. Open a record to see all of it, or delete what shouldn’t be there.'],
    log: ['Activity log', 'Everything admins did, newest first.']
  };
  const STATUS = {
    students: [['all', 'All students'], ['real', 'Real accounts'], ['banned', 'Banned'], ['unconfirmed', 'Email not confirmed'], ['sample', 'Sample profiles']],
    projects: [['all', 'All projects'], ['active', 'Active'], ['completed', 'Completed'], ['banned', 'Banned'], ['featured', 'Featured'], ['sample', 'Sample projects']]
  };
  const REASONS = {
    student: ['Harassing other students', 'Fake or stolen identity', 'Spam or scams', 'Not a university student'],
    project: ['Asks students for money', 'Spam or advertising', 'Asks for coursework or exam cheating', 'Offensive content', 'Misleading details']
  };
  /** action in the log: [icon, tone, words] */
  const DONE = {
    ban: ['circle-x', 'danger', 'banned'], unban: ['undo-2', 'good', 'unbanned'], delete: ['trash-2', 'danger', 'deleted'],
    'confirm-email': ['mail', 'good', 'confirmed the email of'], 'password-link': ['key-round', '', 'sent a password link to'],
    'approve-admin': ['shield', 'good', 'approved the admin account of'], 'reject-admin': ['circle-x', '', 'rejected the admin request of'], 'remove-admin': ['circle-x', 'danger', 'took admin access away from'],
    feature: ['star', 'good', 'featured'], unfeature: ['star', '', 'stopped featuring']
  };

  CC.pages.admin = function (main) {
    const me = CC.api.auth.currentUser();
    if (!me.admin) {
      main.innerHTML = ui.emptyState({ art: 'people', title: 'Admins only', message: 'You’re logged in as a student. Admins have their own account.', action: { label: 'Log in as admin' } });
      main.querySelector('[data-empty-action]').addEventListener('click', (e) => { ui.busy(e.currentTarget, CC.api.auth.logout()).then(() => { if (CC.demoByChoice) CC.leaveDemo(); location.href = 'login.html?as=admin'; }); });
      return;
    }
    if (U.param('welcome')) ui.toast('Password saved', 'You’re logged in as an admin.');
    const wanted = U.param('tab');
    const view = { tab: Object.hasOwn(SECTIONS, wanted) ? wanted : 'overview', q: U.param('q') || '', status: U.param('status') || 'all', page: Number(U.param('page')) || 1 };
    view.kind = U.param('kind') || 'students';
    let items = [];
    let request = 0; // answers to an older search are ignored

    main.innerHTML =
      '<header class="page-head has-scene page-enter">' + CC.ui.scene('hall') + '<div><h1 class="page-head__title">' + SECTIONS[view.tab][0] + '</h1><p class="page-head__sub">' + SECTIONS[view.tab][1] + '</p></div></header>' +
      '<div data-panel></div>';
    const panel = main.querySelector('[data-panel]');
    document.title = SECTIONS[view.tab][0] + ' · CampusConnect';
    const address = (tab, filters) => 'admin.html?' + new URLSearchParams(Object.assign({ tab: tab }, filters));

    function remember() {
      const q = new URLSearchParams({ tab: view.tab });
      if (view.tab === 'database') q.set('kind', view.kind);
      if (view.q) q.set('q', view.q); if (view.status !== 'all') q.set('status', view.status); if (view.page > 1) q.set('page', view.page);
      history.replaceState(null, '', '?' + q);
    }
    function failed(err) {
      panel.innerHTML = ui.emptyState({ art: 'folder', title: 'This didn’t load', message: err.message, action: { label: 'Try again', icon: 'refresh-cw' } });
      panel.querySelector('[data-empty-action]').addEventListener('click', () => open());
    }
    function open() {
      remember();
      if (view.tab === 'overview') return overview();
      if (view.tab === 'database') return CC.pages.adminDatabase(panel, view, remember, failed);
      if (view.tab === 'log') { panel.innerHTML = '<div class="adm-list" data-list>' + ui.loading() + '</div><div class="adm-pages" data-pages></div>'; return load(); }
      const noun = view.tab === 'students' ? 'student' : 'project';
      panel.innerHTML = '<div class="adm-tools"><div class="adm-tools__search" data-search>' + ui.searchBar({ id: 'admin-q', size: 'sm', value: view.q, label: 'Search ' + view.tab, placeholder: noun === 'student' ? 'Name, email or student ID' : 'Title, text or owner' }) + '</div>' +
        '<label class="visually-hidden" for="admin-status">Show</label><select class="select select--sm adm-tools__status" id="admin-status">' + STATUS[view.tab].map((s) => '<option value="' + s[0] + '"' + (s[0] === view.status ? ' selected' : '') + '>' + s[1] + '</option>').join('') + '</select>' +
        '<span class="adm-tools__count" data-total role="status"></span></div>' +
        '<div class="adm-list" data-list>' + ui.loading() + '</div><div class="adm-pages" data-pages></div>';
      ui.bindSearch(panel.querySelector('[data-search]'), (q) => { view.q = q; view.page = 1; load(); });
      panel.querySelector('#admin-status').addEventListener('change', (e) => { view.status = e.target.value; view.page = 1; load(); });
      return load();
    }

    /* ---------------------------------------------------------- Overview */
    function overview() {
      panel.innerHTML = ui.loading();
      const mine = ++request;
      return Promise.all([CC.api.admin.overview(), CC.api.admin.log({ page: 1 }), CC.api.admin.students({ status: 'real', page: 1 }), CC.api.admin.projects({ page: 1 })]).then(([o, log, people, posts]) => {
        if (mine !== request) return;
        const fact = (label, n, tab, status) => '<li><span>' + label + '</span><span class="cluster" style="flex-wrap:nowrap"><strong>' + n + '</strong>' + (n ? '<a class="btn btn--text btn--sm" href="' + U.esc(address(tab, { status: status })) + '" aria-label="View: ' + label + '">View</a>' : '') + '</span></li>';
        const incomplete = !me.avatar || !me.jobTitle;
        panel.innerHTML = (incomplete ? '<div class="callout adm-callout">' + CC.icon('user', { size: 18 }) + '<div><strong>Complete your profile.</strong> Add your photo and role, so the other admins know who you are. <a href="profile.html?edit=1">Edit profile</a></div></div>' : '') +
          '<div class="stat-strip adm-stats">' +
            ui.dashboardStat({ value: o.students, label: 'Students', icon: 'users', note: o.newStudents ? o.newStudents + ' new this week' : '' }) +
            ui.dashboardStat({ value: o.activeProjects, label: 'Active projects', icon: 'folder-kanban', note: o.newProjects ? o.newProjects + ' new this week' : '' }) +
            ui.dashboardStat({ value: o.completedProjects, label: 'Completed projects', icon: 'circle-check' }) +
            ui.dashboardStat({ value: o.pendingApplications, label: 'Open applications', icon: 'file-text' }) + '</div>' +
          '<div class="adm-grid"><section class="panel" aria-labelledby="adm-look"><div class="panel__head"><h2 class="panel__title" id="adm-look">Accounts and posts to check</h2></div><div class="panel__body"><ul class="adm-facts" role="list">' +
            fact('Emails not confirmed', o.unconfirmed, 'students', 'unconfirmed') + fact('Banned students', o.bannedStudents, 'students', 'banned') + fact('Banned projects', o.bannedProjects, 'projects', 'banned') + fact('Sample profiles', o.sampleStudents, 'students', 'sample') +
          '</ul></div></section>' +
          '<section class="panel" aria-labelledby="adm-recent"><div class="panel__head"><h2 class="panel__title" id="adm-recent">Latest admin activity</h2>' + (log.total > 5 ? '<a class="btn btn--text btn--sm" href="admin.html?tab=log">See all</a>' : '') + '</div>' +
            (log.items.length ? '<div>' + log.items.slice(0, 5).map(logRow).join('') + '</div>' : '<div class="panel__body"><p class="text-secondary text-sm">Nothing yet. Bans, deletions and other changes will be listed here.</p></div>') + '</section>' +
          newest('Newest students', 'students', people.items.map((s) => brief(ui.avatar(s, 'sm'), address('students', { q: s.id }), s.name, s.university + ' · joined ' + U.timeAgo(s.createdAt), s.banned ? ui.badge('banned') : s.emailConfirmed ? '' : ui.badge('pending', 'Not confirmed')))) +
          newest('Newest projects', 'projects', posts.items.map((p) => brief('<span class="adm-brief__icon">' + CC.icon(D.findCategory(p.category).icon, { size: 16 }) + '</span>', address('projects', { q: p.id }), p.title, (p.owner ? p.owner.name : 'Deleted account') + ' · posted ' + U.timeAgo(p.createdAt), p.banned ? ui.badge('banned') : p.sample ? sample(p) : ''))) + '</div>';
        ui.animateStats(panel);
      }).catch((err) => { if (mine === request) failed(err); });
    }

    /** A dashboard panel with the five latest records; each opens in its section. */
    function newest(title, tab, rows) {
      return '<section class="panel" aria-labelledby="adm-new-' + tab + '"><div class="panel__head"><h2 class="panel__title" id="adm-new-' + tab + '">' + title + '</h2><a class="btn btn--text btn--sm" href="admin.html?tab=' + tab + '">See all</a></div>' +
        (rows.length ? '<ul class="adm-briefs" role="list">' + rows.slice(0, 5).join('') + '</ul>' : '<div class="panel__body"><p class="text-secondary text-sm">Nothing here yet.</p></div>') + '</section>';
    }
    function brief(picture, href, name, detail, mark) {
      return '<li class="adm-brief">' + picture + '<div><a href="' + U.esc(href) + '">' + U.esc(name) + '</a><p>' + U.esc(detail) + '</p></div>' + mark + '</li>';
    }

    /* -------------------------------------------------------------- Lists */
    function load() {
      remember();
      const mine = ++request, list = panel.querySelector('[data-list]');
      list.classList.add('is-stale');
      return CC.api.admin[view.tab](view).then((r) => {
        if (mine !== request) return;
        items = r.items; view.page = r.page;
        const total = panel.querySelector('[data-total]');
        if (total) total.textContent = U.plural(r.total, view.tab === 'students' ? 'student' : 'project');
        list.classList.remove('is-stale');
        list.innerHTML = items.length ? items.map(ROW[view.tab]).join('') : ui.emptyState(view.tab === 'log'
          ? { art: 'folder', title: 'Nothing yet', message: 'Bans, deletions and other changes will be listed here.', compact: true }
          : { art: 'search', title: 'No ' + view.tab + ' found', message: view.q ? 'Try another search, or change the filter.' : 'Nothing matches this filter.', compact: true });
        ui.initDropdowns(list);
        ui.pagination(panel.querySelector('[data-pages]'), r.page, r.pages, (n) => { view.page = n; load(); window.scrollTo({ top: 0, behavior: U.reducedMotion() ? 'auto' : 'smooth' }); });
      }).catch((err) => { if (mine === request) failed(err); });
    }

    const menuItem = (action, id, icon, label, danger) => '<button type="button" class="dropdown__item' + (danger ? ' dropdown__item--danger' : '') + '" role="menuitem" data-act="' + action + '" data-id="' + U.esc(id) + '">' + CC.icon(icon, { size: 16 }) + label + '</button>';
    const menuLink = (href, icon, label) => '<a class="dropdown__item" role="menuitem" href="' + href + '">' + CC.icon(icon, { size: 16 }) + label + '</a>';
    function actions(x, name, entries) {
      return '<div class="adm-row__actions"><button type="button" class="btn ' + (x.banned ? 'btn--secondary' : 'btn--danger-ghost') + ' btn--sm" data-act="' + (x.banned ? 'unban' : 'ban') + '" data-id="' + U.esc(x.id) + '" aria-label="' + (x.banned ? 'Unban ' : 'Ban ') + U.esc(name) + '">' + (x.banned ? 'Unban' : 'Ban') + '</button>' +
        '<div class="dropdown" data-dropdown><button type="button" class="btn btn--ghost btn--icon btn--sm" data-dropdown-trigger aria-label="More actions for ' + U.esc(name) + '">' + CC.icon('ellipsis', { size: 18 }) + '</button><div class="dropdown__menu" role="menu">' + entries + '</div></div></div>';
    }
    const reason = (x) => (x.banned ? '<p class="adm-row__reason">Banned ' + U.formatDate(x.banned.at) + '. ' + U.esc(x.banned.reason) + '</p>' : '');
    const sample = (x) => (x.sample ? ui.badge('draft', 'Sample') : '');

    function studentRow(s) {
      const link = 'profile.html?id=' + encodeURIComponent(s.id);
      return '<article class="adm-row"><div class="adm-row__who">' + ui.avatar(s, 'md') + '<div><h2 class="adm-row__title"><a href="' + link + '">' + U.esc(s.name) + '</a>' +
          (s.banned ? ui.badge('banned') : '') + sample(s) + (s.emailConfirmed ? '' : ui.badge('pending', 'Email not confirmed')) + '</h2>' +
        '<p class="adm-row__meta"><span>' + U.esc(s.email) + '</span><span>ID ' + U.esc(s.studentId) + '</span><span>' + U.esc(s.university) + '</span></p>' +
        '<p class="adm-row__meta"><span>Joined ' + U.formatDate(s.createdAt) + '</span><span>Active ' + U.timeAgo(s.lastActive) + '</span><span>' + U.plural(s.projects, 'project') + ' posted</span></p>' + reason(s) + '</div></div>' +
        actions(s, s.name, menuLink(link, 'user', 'View profile') +
          (s.projects ? menuLink(U.esc(address('projects', { q: s.id })), 'folder-kanban', 'See their projects') : '') +
          (s.emailConfirmed ? '' : menuItem('confirm', s.id, 'mail', 'Confirm email for them')) +
          (s.sample || s.banned ? '' : menuItem('password', s.id, 'key-round', 'Email a password link')) +
          '<div class="dropdown__sep"></div>' + menuItem('delete', s.id, 'trash-2', 'Delete account', true)) + '</article>';
    }

    function projectRow(p) {
      const link = 'project.html?id=' + encodeURIComponent(p.id), hidden = p.banned || p.ownerBanned;
      return '<article class="adm-row"><div class="adm-row__who"><span class="adm-row__icon"' + (p.banned ? ' data-tone="danger"' : '') + '>' + CC.icon(D.findCategory(p.category).icon, { size: 20 }) + '</span><div><h2 class="adm-row__title"><a href="' + link + '">' + U.esc(p.title) + '</a>' +
          (p.banned ? ui.badge('banned') : ui.badge(p.status)) + (p.featured ? ui.badge('active', 'Featured') : '') + (p.ownerBanned ? ui.badge('banned', 'Owner banned') : '') + sample(p) + '</h2>' +
        '<p class="adm-row__meta"><span>' + U.esc(p.summary) + '</span></p>' +
        '<p class="adm-row__meta"><span>By ' + U.esc(p.owner ? p.owner.name : 'a deleted account') + '</span><span>Posted ' + U.formatDate(p.createdAt) + '</span><span>' + U.plural(p.applicants, 'application') + '</span><span>' + U.plural(p.members, 'member') + '</span></p>' + reason(p) + '</div></div>' +
        actions(p, p.title, menuLink(link, 'eye', 'View project') +
          (p.owner ? menuLink(U.esc(address('students', { q: p.owner.id })), 'user', 'Find the owner') : '') +
          (p.featured ? menuItem('unfeature', p.id, 'star', 'Stop featuring') : p.status === 'active' && !hidden ? menuItem('feature', p.id, 'star', 'Feature on the home page') : '') +
          '<div class="dropdown__sep"></div>' + menuItem('delete', p.id, 'trash-2', 'Delete project', true)) + '</article>';
    }

    function logRow(l) {
      const d = DONE[l.action] || ['activity', '', l.action];
      return '<article class="adm-row adm-row--action"><div class="adm-row__who"><span class="adm-row__icon" data-tone="' + d[1] + '">' + CC.icon(d[0], { size: 18 }) + '</span><div><p class="text-sm"><strong>' + U.esc(l.adminName) + '</strong> ' + U.esc(d[2]) + ' ' + ({ project: 'the project ', admin: l.action === 'delete' ? 'the admin account of ' : '' }[l.targetType] || '') + '<strong>' + U.esc(l.targetName) + '</strong></p>' +
        '<p class="adm-row__meta"><time datetime="' + l.createdAt + '">' + U.formatDate(l.createdAt) + ', ' + U.formatTime(l.createdAt) + '</time>' + (l.reason ? '<span>Reason: ' + U.esc(l.reason) + '</span>' : '') + '</p></div></div></article>';
    }
    const ROW = { students: studentRow, projects: projectRow, log: logRow };

    /* ------------------------------------------------------------ Actions */
    /** Runs a change behind an open dialog or menu, then reloads the list. */
    function run(promise, title, message) {
      return promise.then(() => { ui.toast(title, message); return load(); });
    }
    const trouble = (err) => { ui.toast.error('That didn’t work', err.message); load(); };

    function banDialog(kind, x, name) {
      const student = kind === 'student';
      const m = ui.modal({
        title: student ? 'Ban ' + name + '?' : 'Ban this project?', icon: 'circle-alert', iconTone: 'danger',
        description: student ? 'They’re signed out and can’t log in. Their profile and projects are hidden until you unban them. They see the reason when they try to log in.'
          : '“' + name + '” disappears for everyone except its owner, who gets a notification with your reason. You can undo this.',
        body: '<form id="ban-form" class="stack" novalidate><div class="cluster" role="group" aria-label="Common reasons">' + REASONS[kind].map((r) => '<button type="button" class="tag" data-reason>' + r + '</button>').join('') + '</div>' +
          ui.field({ id: 'ban-reason', label: 'Reason', type: 'textarea', rows: 3, required: true, max: 300, attrs: ' minlength="3"', placeholder: 'Pick one above or write your own.' }) + '</form>',
        footer: '<button type="button" class="btn btn--secondary" data-close>Cancel</button><button type="submit" form="ban-form" class="btn btn--danger">' + (student ? 'Ban student' : 'Ban project') + '</button>'
      });
      const form = m.root.querySelector('form'), box = form.querySelector('textarea');
      U.on(form, 'click', '[data-reason]', (e, b) => { box.value = b.textContent; box.dispatchEvent(new Event('input', { bubbles: true })); ui.validateField(box); box.focus(); });
      ui.bindForm(form, () => {
        const api = student ? CC.api.admin.banStudent : CC.api.admin.banProject;
        ui.busy(m.root.querySelector('[type="submit"]'), api(x.id, box.value.trim())).then(() => { m.close(); ui.toast(student ? name + ' is banned' : 'Project banned', student ? '' : 'Its owner has been told why.'); load(); }).catch((err) => ui.toast.error('Couldn’t ban', err.message));
      });
    }

    /** Deleting an account can't be undone, so the name has to be typed. */
    function deleteStudent(s) {
      const m = ui.modal({
        title: 'Delete ' + s.name + '’s account?', icon: 'circle-alert', iconTone: 'danger',
        description: 'This removes their profile, ' + (s.projects ? U.plural(s.projects, 'project') + ', ' : '') + 'applications, messages and photos for everyone. It can’t be undone, and they could sign up again. To keep someone out, ban them instead.',
        body: '<form id="delete-form" novalidate>' + ui.field({ id: 'delete-name', label: 'Type ' + s.name + ' to confirm', required: true, attrs: ' autocomplete="off" data-msg-required="Type the name to confirm."' }) + '</form>',
        footer: '<button type="button" class="btn btn--secondary" data-close>Cancel</button><button type="submit" form="delete-form" class="btn btn--danger" disabled>Delete account</button>'
      });
      const form = m.root.querySelector('form'), input = form.querySelector('input'), btn = m.root.querySelector('[type="submit"]');
      const same = () => input.value.trim().replace(/\s+/g, ' ').toLowerCase() === s.name.trim().replace(/\s+/g, ' ').toLowerCase();
      input.addEventListener('input', () => { btn.disabled = !same(); });
      ui.bindForm(form, () => {
        if (!same()) return;
        ui.busy(btn, CC.api.admin.deleteStudent(s.id)).then(() => { m.close(); ui.toast('Account deleted', { type: 'info', message: s.name }); load(); }).catch((err) => ui.toast.error('Couldn’t delete the account', err.message));
      });
    }

    U.on(panel, 'click', '[data-act]', (e, b) => {
      const x = items.find((i) => i.id === b.dataset.id), act = b.dataset.act, api = CC.api.admin;
      if (!x) return;
      if (view.tab === 'students') {
        if (act === 'ban') banDialog('student', x, x.name);
        if (act === 'delete') deleteStudent(x);
        if (act === 'unban') ui.busy(b, run(api.unbanStudent(x.id), x.name + ' is unbanned', 'They can log in again and their projects are back.')).catch(trouble);
        if (act === 'confirm') ui.confirm({ title: 'Confirm this email for them?', message: 'Only do this if you’re sure ' + x.email + ' belongs to ' + x.name + '. They can then post, apply and message.', confirmText: 'Confirm email', icon: 'mail' }).then((ok) => { if (ok) run(api.confirmEmail(x.id), 'Email confirmed', x.name + ' can now post and apply.').catch(trouble); });
        if (act === 'password') ui.confirm({ title: 'Email a password link?', message: x.email + ' gets a link to choose a new password. It works for 30 minutes.', confirmText: 'Send link', icon: 'key-round' }).then((ok) => { if (ok) run(api.sendPasswordLink(x.id), 'Link sent', 'Sent to ' + x.email + '.').catch(trouble); });
        return;
      }
      if (act === 'ban') banDialog('project', x, x.title);
      if (act === 'unban') ui.busy(b, run(api.unbanProject(x.id), 'Project unbanned', x.title + ' is visible again.')).catch(trouble);
      if (act === 'feature' || act === 'unfeature') run(api.setFeatured(x.id, act === 'feature'), act === 'feature' ? 'Now featured' : 'No longer featured', x.title).catch(trouble);
      if (act === 'delete') ui.confirm({ title: 'Delete “' + x.title + '”?', message: 'The project and its ' + U.plural(x.applicants, 'application') + ' are removed for everyone, and the owner is told. This can’t be undone. To hide it for now, ban it instead.', confirmText: 'Delete project', danger: true }).then((ok) => { if (ok) run(api.deleteProject(x.id), 'Project deleted', { type: 'info', message: x.title }).catch(trouble); });
    });

    open();
  };
})(window.CC = window.CC || {});
