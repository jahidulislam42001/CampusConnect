/**
 * Admin dashboard > Database: every record on the site, by kind. Admins open a record to see all of it, and delete
 * the ones they pick or a whole kind. What is private never reaches this page: each record only names it in `hidden`.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  const D = CC.data;
  const ui = CC.ui;

  const date = (v) => (v ? U.formatDate(v) + ', ' + U.formatTime(v) : '');
  const LINKS = { confirm: 'Confirm an email', reset: 'New student password', admin: 'New admin’s first password', 'admin-reset': 'New admin password', 'admin-review': 'Approve or remove an admin', 'admin-code': 'Code for a new admin', 'admin-wait': 'Sign-up page waiting for approval' };

  /**
   * one, many: words. lost: what else a deletion does. row(record, name) -> [title, details, badges];
   * name(id) gives the name of a person or project. icon: a name, or the person whose photo to show.
   */
  const KINDS = {
    students: { label: 'Students', one: 'student', icon: 'users', find: 'Name, email or student ID', lost: 'Their projects, applications, messages and photos go too.',
      row: (r) => [r.name, [r.email, r.university, 'joined ' + U.formatDate(r.createdAt)], (r.bannedAt ? ui.badge('banned') : '') + (r.isSample ? ui.badge('draft', 'Sample') : '')] },
    projects: { label: 'Projects', one: 'project', icon: 'folder-kanban', find: 'Title, text or owner', lost: 'Their applications and team updates go too, and the owners are told.',
      row: (r, name) => [r.title || 'Private draft', ['By ' + name(r.ownerId), 'created ' + U.formatDate(r.createdAt)], ui.badge(r.bannedAt ? 'banned' : r.status) + (r.isSample ? ui.badge('draft', 'Sample') : '')] },
    applications: { label: 'Applications', one: 'application', icon: 'file-text', find: 'Student, project or text', lost: 'Students who were already accepted stay on the team.',
      row: (r, name) => [name(r.applicantId) + ' → ' + name(r.projectId), [r.role, 'sent ' + U.formatDate(r.createdAt)], ui.badge(r.status)] },
    messages: { label: 'Messages', one: 'message', icon: 'message-square', find: 'Sender or receiver', lost: 'They disappear for both students.',
      row: (r, name) => [name(r.senderId) + ' → ' + name(r.receiverId), [date(r.timestamp), 'text hidden'], ''] },
    notifications: { label: 'Notifications', one: 'notification', icon: 'bell', find: 'Student, project or title', lost: '',
      row: (r, name) => [r.title, ['To ' + name(r.userId), date(r.createdAt), r.read ? 'read' : 'unread'], ''] },
    activity: { label: 'Team updates', one: 'team update', icon: 'activity', find: 'Student or project', lost: 'They disappear from the project’s team page.',
      row: (r, name) => [name(r.actorId) + ' ' + (r.text || '(hidden)'), [name(r.projectId), date(r.createdAt)], ''] },
    photos: { label: 'Photos', one: 'photo', icon: 'image', find: 'Owner’s name', lost: 'They disappear from the profiles that show them.',
      row: (r, name) => ['Photo by ' + name(r.ownerId), ['added ' + U.formatDate(r.createdAt)], ''] },
    admins: { label: 'Admins', one: 'admin account', icon: 'shield', find: 'Name or email', lost: 'They’re signed out and need a new approval to come back.', keeps: 'Your own account stays.',
      row: (r) => [r.name, [r.jobTitle, r.email, 'asked ' + U.formatDate(r.createdAt)], ui.badge({ approved: 'accepted', rejected: 'rejected' }[r.status] || 'pending', { approved: 'Approved', rejected: 'Rejected' }[r.status] || 'Waiting')] },
    'sign-ins': { label: 'Sign-ins', one: 'sign-in', icon: 'key-round', find: 'Name or email', lost: 'These people have to log in again.', keeps: 'You stay logged in here.',
      row: (r, name) => [name(r.userId), [r.admin ? 'admin' : 'student', 'since ' + date(r.createdAt), 'until ' + U.formatDate(r.expiresAt)], ''] },
    links: { label: 'Emailed links', one: 'emailed link', icon: 'link', find: 'Name or email', lost: 'The links in those emails stop working.', keeps: 'Links the CampusConnect inbox uses to approve or remove admins stay.',
      row: (r, name) => [LINKS[r.kind] || r.kind, ['For ' + (r.userId ? name(r.userId) : 'someone signing up'), 'works until ' + date(r.expiresAt)], ''] },
    log: { label: 'Admin log', one: 'log entry', many: 'log entries', icon: 'clipboard-list', find: 'Admin, name or reason', lost: 'The history of what admins did is gone. This deletion itself is still written down.',
      row: (r) => [r.adminName + ': ' + r.action.replace(/-/g, ' ') + ' ' + r.targetName, [date(r.createdAt), r.reason], ''] }
  };
  const count = (k, n) => U.plural(n, KINDS[k].one, KINDS[k].many);

  /* ------------------------------------------------------- One record */
  const LABELS = { id: 'ID', studentId: 'Student ID', isSample: 'Sample', emailVerifiedAt: 'Email confirmed', bannedAt: 'Banned', banReason: 'Ban reason', ownerId: 'Owner', applicantId: 'Applicant', projectId: 'Project', senderId: 'From', receiverId: 'To', userId: 'Belongs to', fromId: 'From', actorId: 'Who', adminId: 'Admin', targetId: 'Target ID', collabMethod: 'Works', timestamp: 'Sent', thumb: 'Picture', jobTitle: 'Role' };
  const labelOf = (key) => LABELS[key] || key.replace(/([A-Z])/g, ' $1').toLowerCase().replace(/^./, (c) => c.toUpperCase()).replace(/ at$/, '');
  const EMPTY = '<span class="text-muted">Empty</span>';

  /** Any stored value as HTML: text, dates, pictures, lists and records inside records. */
  function valueOf(v, key, names) {
    if (v == null || v === '' || (Array.isArray(v) && !v.length)) return EMPTY;
    if (typeof v === 'boolean') return v ? 'Yes' : 'No';
    if (Array.isArray(v)) return v.every((x) => typeof x !== 'object' && !/^(\/api\/images\/|data:image)/.test(x)) ? v.map((x) => valueOf(x, key, names)).join(key === 'bookmarks' ? '<br>' : ', ') : v.map((x) => '<div class="adm-nested">' + valueOf(x, key, names) + '</div>').join('');
    if (typeof v === 'object') return fieldsOf(v, names) || EMPTY;
    const s = String(v);
    if (/^(\/api\/images\/|data:image\/|assets\/)/.test(s)) return '<img class="adm-picture" src="' + U.esc(s) + '" alt="' + labelOf(key) + '" loading="lazy">';
    if (/^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(s)) return date(s);
    if (key !== 'id' && Object.hasOwn(names, s)) return U.esc(names[s]) + ' <span class="adm-id">' + U.esc(s) + '</span>';
    return U.esc(s);
  }
  function fieldsOf(record, names) {
    const rows = Object.keys(record).map((k) => '<div><dt>' + U.esc(labelOf(k)) + '</dt><dd>' + valueOf(record[k], k, names) + '</dd></div>');
    return rows.length ? '<dl class="adm-fields">' + rows.join('') + '</dl>' : '';
  }

  /** view: { kind, q, page }, shared with the address bar through remember(). failed(err) shows the error in the panel. */
  CC.pages = CC.pages || {};
  CC.pages.adminDatabase = function (panel, view, remember, failed) {
    if (!Object.hasOwn(KINDS, view.kind)) view.kind = 'students';
    let items = [], names = {}, counts = {}, request = 0;
    let picked = new Set();
    const nameOf = (id) => (Object.hasOwn(names, id) ? names[id] : id ? 'someone deleted' : 'the site');
    const $ = (s) => panel.querySelector(s);

    panel.innerHTML = '<div class="adm-kinds" role="group" aria-label="Kind of record">' + Object.keys(KINDS).map((k) => '<button type="button" class="tag tag--lg" data-kind="' + k + '">' + CC.icon(KINDS[k].icon, { size: 15 }) + KINDS[k].label + ' <span data-count="' + k + '"></span></button>').join('') + '</div>' +
      '<p class="adm-note">' + CC.icon('lock', { size: 15 }) + '<span>Passwords, sign-in codes, the text of private messages and unposted drafts are never shown here.</span></p>' +
      '<div data-records></div>';

    function open() {
      const k = KINDS[view.kind];
      panel.querySelectorAll('[data-kind]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.kind === view.kind)));
      $('[data-records]').innerHTML = '<div class="adm-tools"><div class="adm-tools__search" data-search>' + ui.searchBar({ id: 'records-q', size: 'sm', value: view.q, label: 'Search ' + k.label.toLowerCase(), placeholder: k.find }) + '</div><span class="adm-tools__count" data-total role="status"></span></div>' +
        '<div class="adm-bulk"><label class="check"><input type="checkbox" data-all><span>Select this page</span></label><button type="button" class="btn btn--danger-ghost btn--sm" data-delete-picked disabled>Delete selected</button>' +
        '<button type="button" class="btn btn--danger-ghost btn--sm adm-bulk__all" data-delete-all hidden></button></div>' +
        '<div class="adm-list" data-list>' + ui.loading() + '</div><div class="adm-pages" data-pages></div>';
      ui.bindSearch($('[data-search]'), (q) => { view.q = q; view.page = 1; load(); });
      return load();
    }

    function load() {
      remember();
      const mine = ++request, list = $('[data-list]');
      picked = new Set(); showPicked();
      list.classList.add('is-stale');
      return Promise.all([CC.api.admin.records(view.kind, view), CC.api.admin.recordCounts()]).then(([r, c]) => {
        if (mine !== request) return;
        items = r.items; names = r.names; counts = c; view.page = r.page;
        panel.querySelectorAll('[data-count]').forEach((el) => { el.textContent = c[el.dataset.count]; });
        $('[data-total]').textContent = count(view.kind, r.total) + (view.q ? ' found' : '');
        list.classList.remove('is-stale');
        list.innerHTML = items.length ? items.map(row).join('') : ui.emptyState({ art: view.q ? 'search' : 'folder', title: 'No ' + KINDS[view.kind].label.toLowerCase() + (view.q ? ' found' : ''), message: view.q ? 'Try another search.' : 'There is nothing of this kind in the database.', compact: true });
        const all = $('[data-delete-all]');
        all.hidden = !c[view.kind]; all.textContent = 'Delete all ' + KINDS[view.kind].label.toLowerCase();
        showPicked();
        ui.pagination($('[data-pages]'), r.page, r.pages, (n) => { view.page = n; load(); window.scrollTo({ top: 0, behavior: U.reducedMotion() ? 'auto' : 'smooth' }); });
      }).catch((err) => { if (mine === request) failed(err); });
    }

    function row(r) {
      const k = KINDS[view.kind], [title, details, badges] = k.row(r, nameOf);
      const picture = ['students', 'admins'].includes(view.kind) ? ui.avatar(r, 'sm') : view.kind === 'photos' ? '<img class="adm-thumb" src="/api/images/' + encodeURIComponent(r.id) + '" alt="" loading="lazy">' : '<span class="adm-brief__icon">' + CC.icon(k.icon, { size: 16 }) + '</span>';
      return '<article class="adm-row adm-row--record"><label class="check"><input type="checkbox" data-pick="' + U.esc(r.id) + '"' + (r.kept ? ' disabled' : '') + '><span class="visually-hidden">Select ' + U.esc(title) + '</span></label>' + picture +
        '<div><h2 class="adm-row__title"><button type="button" data-open="' + U.esc(r.id) + '">' + U.esc(title) + '</button>' + badges + (r.kept && view.kind !== 'links' ? ui.badge('active', view.kind === 'admins' ? 'You' : 'This browser') : '') + '</h2>' +
        '<p class="adm-row__meta">' + details.filter(Boolean).map((d) => '<span>' + U.esc(d) + '</span>').join('') + '</p></div>' +
        '<button type="button" class="btn btn--ghost btn--icon btn--sm" data-remove="' + U.esc(r.id) + '" aria-label="Delete ' + U.esc(title) + '"' + (r.kept ? ' disabled title="' + U.esc(r.kept) + '"' : '') + '>' + CC.icon('trash-2', { size: 17 }) + '</button></article>';
    }

    function showPicked() {
      const free = items.filter((r) => !r.kept), all = $('[data-all]'), btn = $('[data-delete-picked]');
      btn.disabled = !picked.size; btn.textContent = 'Delete selected' + (picked.size ? ' (' + picked.size + ')' : '');
      all.disabled = !free.length; all.checked = !!free.length && picked.size === free.length; all.indeterminate = picked.size > 0 && !all.checked;
      panel.querySelectorAll('[data-pick]').forEach((c) => { c.checked = picked.has(c.dataset.pick); });
    }

    function show(r) {
      const { hidden, kept, ...fields } = r, title = KINDS[view.kind].row(r, nameOf)[0];
      const m = ui.modal({
        drawer: true, title: title,
        body: (view.kind === 'photos' ? '<img class="adm-photo" src="/api/images/' + encodeURIComponent(r.id) + '" alt="' + U.esc(title) + '">' : '') + fieldsOf(fields, names) +
          (hidden.length ? '<p class="adm-note">' + CC.icon('lock', { size: 15 }) + '<span>Hidden because it’s private: ' + U.esc(hidden.map((h) => (h === 'content' ? 'message text' : labelOf(h).toLowerCase())).join(', ')) + '.</span></p>' : '') + (kept ? '<p class="adm-note">' + CC.icon('info', { size: 15 }) + '<span>Can’t be deleted here. ' + U.esc(kept) + '</span></p>' : ''),
        footer: '<button type="button" class="btn btn--secondary" data-close>Close</button>' + (kept ? '' : '<button type="button" class="btn btn--danger" data-remove-this>Delete</button>')
      });
      const b = m.root.querySelector('[data-remove-this]');
      if (b) b.addEventListener('click', () => { m.close(); removeThese([r.id]); });
    }

    const done = (r) => { ui.toast('Deleted', { type: 'info', message: count(view.kind, r.deleted) }); return load(); };
    const trouble = (err) => { ui.toast.error('Nothing was deleted', err.message); load(); };

    function removeThese(ids) {
      const kind = view.kind, one = ids.length === 1 && items.find((r) => r.id === ids[0]), lost = KINDS[kind].lost;
      ui.confirm({ title: one ? 'Delete “' + KINDS[kind].row(one, nameOf)[0] + '”?' : 'Delete ' + count(kind, ids.length) + '?', message: (lost ? lost + ' ' : '') + 'This can’t be undone.', confirmText: 'Delete', danger: true })
        .then((ok) => { if (ok) return CC.api.admin.deleteRecords(kind, ids).then(done); }).catch(trouble);
    }

    /** Everything of one kind: the admin types what is about to go. */
    function removeAll() {
      const kind = view.kind, k = KINDS[kind], phrase = 'delete ' + kind;
      const m = ui.modal({
        title: 'Delete all ' + k.label.toLowerCase() + '?', icon: 'circle-alert', iconTone: 'danger',
        description: 'This removes ' + count(kind, counts[kind]) + ' from the site' + (view.q ? ', not only the ones you searched for' : '') + '. ' + (k.lost ? k.lost + ' ' : '') + (k.keeps ? k.keeps + ' ' : '') + 'There is no backup to bring them back.',
        body: '<form id="clear-form" novalidate>' + ui.field({ id: 'clear-phrase', label: 'Type “' + phrase + '” to confirm', required: true, attrs: ' autocomplete="off" autocapitalize="none" data-msg-required="Type the words to confirm."' }) + '</form>',
        footer: '<button type="button" class="btn btn--secondary" data-close>Cancel</button><button type="submit" form="clear-form" class="btn btn--danger" disabled>Delete all ' + k.label.toLowerCase() + '</button>'
      });
      const form = m.root.querySelector('form'), input = form.querySelector('input'), btn = m.root.querySelector('[type="submit"]');
      const same = () => input.value.trim().toLowerCase() === phrase;
      input.addEventListener('input', () => { btn.disabled = !same(); });
      ui.bindForm(form, () => {
        if (same()) ui.busy(btn, CC.api.admin.clearRecords(kind, phrase)).then((r) => { m.close(); view.page = 1; return done(r); }).catch((err) => ui.toast.error('Nothing was deleted', err.message));
      });
    }

    U.on(panel, 'click', '[data-kind]', (e, b) => { view.kind = b.dataset.kind; view.q = ''; view.page = 1; items = []; open(); });
    U.on(panel, 'click', '[data-open]', (e, b) => { const r = items.find((x) => x.id === b.dataset.open); if (r) show(r); });
    U.on(panel, 'click', '[data-remove]', (e, b) => removeThese([b.dataset.remove]));
    U.on(panel, 'click', '[data-delete-picked]', () => removeThese([...picked]));
    U.on(panel, 'click', '[data-delete-all]', removeAll);
    U.on(panel, 'change', '[data-pick]', (e, c) => { if (c.checked) picked.add(c.dataset.pick); else picked.delete(c.dataset.pick); showPicked(); });
    U.on(panel, 'change', '[data-all]', (e, c) => { picked = new Set(c.checked ? items.filter((r) => !r.kept).map((r) => r.id) : []); showPicked(); });

    return open();
  };
})(window.CC = window.CC || {});
