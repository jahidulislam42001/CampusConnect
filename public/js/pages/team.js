/**
 * My team: switch between teams you lead or belong to; see project details,
 * leader, members and roles, open positions, milestones and activity.
 * Leaders can invite, remove and re-assign roles and manage milestones.
 */
(function (CC) {
  'use strict';
  const U = CC.utils;
  const D = CC.data;
  const ui = CC.ui;
  CC.pages = CC.pages || {};

  CC.pages.team = function (main) {
    const meId = CC.api.auth.currentUserId();
    let teams = [];
    let current = null;

    main.innerHTML = '<header class="page-head has-scene page-enter">' + CC.ui.scene('table') + '<div><h1 class="page-head__title">My team</h1><p class="page-head__sub">Teams you lead or belong to, with roles, milestones and what everyone has been doing.</p></div></header><div data-switch></div><div data-team>' + ui.loading('Loading your teams…') + '</div>';

    const drawn = CC.api.projects.forMember().then((list) => {
      teams = list.sort((a, b) => (a.status === 'completed') - (b.status === 'completed'));
      if (!teams.length) {
        main.querySelector('[data-team]').innerHTML = ui.emptyState({ art: 'people', title: 'You’re not on a team yet', message: 'Post a project or get accepted to one, and your team will appear here.', action: { label: 'Explore projects', href: 'explore.html' } });
        return;
      }
      const want = U.param('project');
      current = teams.find((t) => t.id === want) || teams[0];
      main.querySelector('[data-switch]').innerHTML = teams.length > 1 ? '<div class="team-switch" role="group" aria-label="Choose a team">' + teams.map((t) => '<button type="button" class="chip" data-team-id="' + t.id + '" aria-pressed="' + (t.id === current.id) + '">' + (t.ownerId === meId ? CC.icon('crown', { size: 15 }) : '') + U.esc(t.title.length > 38 ? t.title.slice(0, 36) + '…' : t.title) + '</button>').join('') + '</div>' : '';
      render();
    });

    U.on(main, 'click', '[data-team-id]', (e, b) => {
      current = teams.find((t) => t.id === b.dataset.teamId);
      U.qsa('[data-team-id]', main).forEach((x) => x.setAttribute('aria-pressed', x === b));
      history.replaceState(null, '', '?project=' + current.id);
      render();
    });

    function refresh() { return CC.api.projects.get(current.id).then((p) => { current = p; teams = teams.map((t) => t.id === p.id ? p : t); render(); }); }

    function render() {
      const p = current;
      const isLead = p.ownerId === meId;
      const members = p.teamMembers.map((m) => Object.assign({}, m, { s: CC.api.students.getSync(m.studentId) })).filter((m) => m.s).sort((a, b) => b.isLeader - a.isLeader);
      const leader = members.find((m) => m.isLeader);
      const filledRoles = members.filter((m) => !m.isLeader).map((m) => m.role.toLowerCase());
      const open = [];
      p.requiredRoles.forEach((r) => { const have = filledRoles.filter((x) => x === r.title.toLowerCase()).length; for (let i = have; i < r.count; i++) open.push(r.title); });
      const nextMs = p.milestones.find((m) => !m.done);

      main.querySelector('[data-team]').innerHTML =
        '<section class="team-hero has-scene page-enter">' + ui.sceneFor(p.id) + '<div>' +
          '<div class="cluster" style="--cluster-gap:var(--space-3)"><span class="type-label" data-type="' + p.projectType + '">' + D.findType(p.projectType).name + '</span>' + ui.badge(p.status) + '</div>' +
          '<h2 style="margin-top:var(--space-3)"><a href="project.html?id=' + p.id + '">' + U.esc(p.title) + '</a></h2>' +
          '<div class="team-hero__meta"><span>' + CC.icon('crown', { size: 16 }) + 'Led by ' + U.esc(leader ? leader.s.name : '—') + '</span><span>' + CC.icon('users', { size: 16 }) + U.plural(members.length, 'member') + '</span><span>' + CC.icon('calendar', { size: 16 }) + 'Deadline ' + U.formatDate(p.deadline) + '</span>' + (nextMs ? '<span>' + CC.icon('flag', { size: 16 }) + 'Next: ' + U.esc(nextMs.title) + ', ' + U.formatShortDate(nextMs.date) + '</span>' : '') + '</div></div>' +
          '<div class="cluster">' + (isLead && p.status !== 'completed' ? '<button type="button" class="btn btn--primary" data-invite>' + CC.icon('user-plus', { size: 18 }) + 'Invite member</button>' : '') + '<a class="btn btn--secondary" href="messages.html?to=' + (isLead ? (members[1] ? members[1].studentId : '') : p.ownerId) + '">' + CC.icon('message-square', { size: 18 }) + (isLead ? 'Message team' : 'Message leader') + '</a></div>' +
        '</section>' +
        '<div class="team-grid"><div style="display:grid;gap:var(--space-7)">' +
          '<section class="panel" aria-labelledby="roster-title"><div class="panel__head"><h3 class="panel__title" id="roster-title">Members and roles</h3><span class="caption">' + (isLead ? 'You lead this team' : 'You’re a member') + '</span></div><div class="roster">' +
            members.map((m) => '<div class="member" data-member="' + m.studentId + '">' + ui.avatar(m.s, 'md', { status: true }) +
              '<div><p class="member__name"><a href="profile.html?id=' + m.studentId + '">' + U.esc(m.s.name) + '</a>' + (m.isLeader ? '<span class="leader-tag">' + CC.icon('crown', { size: 13 }) + 'Team leader</span>' : '') + (m.studentId === meId ? '<span class="caption">(you)</span>' : '') + '</p><p class="member__role" data-role-text>' + U.esc(m.role) + ' · ' + U.esc(m.s.department) + '</p></div>' +
              '<div class="member__actions">' + (m.studentId !== meId ? '<a class="btn btn--ghost btn--icon btn--sm" href="messages.html?to=' + m.studentId + '" aria-label="Message ' + U.esc(m.s.name) + '" data-tip="Message">' + CC.icon('message-square', { size: 16 }) + '</a>' : '') +
                (isLead && !m.isLeader ? '<button type="button" class="btn btn--ghost btn--icon btn--sm" data-assign="' + m.studentId + '" aria-label="Change role for ' + U.esc(m.s.name) + '" data-tip="Change role">' + CC.icon('pencil', { size: 16 }) + '</button><button type="button" class="btn btn--ghost btn--icon btn--sm" data-remove="' + m.studentId + '" aria-label="Remove ' + U.esc(m.s.name) + ' from the team" data-tip="Remove">' + CC.icon('user-minus', { size: 16 }) + '</button>' : '') +
              '</div></div>').join('') +
          '</div>' + (open.length && p.status === 'active' ? '<div class="open-roles"><span>Open positions:</span>' + open.map((r) => '<span class="tag">' + U.esc(r) + '</span>').join('') + (isLead ? '<a class="btn btn--text btn--sm" href="my-projects.html?project=' + p.id + '">Review applicants</a>' : '') + '</div>' : '') + '</section>' +
          '<section class="panel" aria-labelledby="act-title"><div class="panel__head"><h3 class="panel__title" id="act-title">Team activity</h3></div><div class="panel__body"><ul class="mini-feed" role="list" data-activity>' + ui.loading() + '</ul></div></section>' +
        '</div>' +
        '<aside style="display:grid;gap:var(--space-7)">' +
          '<section class="panel" aria-labelledby="ms-title"><div class="panel__head"><h3 class="panel__title" id="ms-title">Milestones and deadlines</h3><span class="caption">' + p.milestones.filter((m) => m.done).length + '/' + p.milestones.length + ' done</span></div><div class="panel__body">' +
            (p.milestones.length ? '<ul class="milestones" role="list">' + p.milestones.map((m, i) => { const n = U.daysUntil(m.date); return '<li class="milestone' + (m.done ? ' is-done' : '') + '"><label class="check"><input type="checkbox" data-ms="' + i + '"' + (m.done ? ' checked' : '') + (isLead ? '' : ' disabled') + ' aria-label="Mark ' + U.esc(m.title) + ' as done"></label><span class="milestone__title">' + U.esc(m.title) + '</span><span class="milestone__date' + (!m.done && n >= 0 && n <= 7 ? ' is-soon' : '') + '">' + U.formatShortDate(m.date) + '</span></li>'; }).join('') + '</ul>' : '<p class="text-sm text-secondary">No milestones yet.' + (isLead ? ' Add the first one below.' : '') + '</p>') +
            (isLead && p.status !== 'completed' ? '<form class="milestone-add" data-ms-form novalidate><label class="visually-hidden" for="ms-title-in">Milestone</label><input class="input input--sm" id="ms-title-in" placeholder="New milestone" required><label class="visually-hidden" for="ms-date">Due date</label><input class="input input--sm" type="date" id="ms-date" required><button class="btn btn--secondary btn--sm" type="submit">Add</button></form>' : '') +
          '</div></section>' +
          '<section class="panel"><div class="panel__head"><h3 class="panel__title">Project details</h3><a class="btn btn--text btn--sm" href="project.html?id=' + p.id + '">Open</a></div><div class="panel__body"><dl class="facts-list" style="display:grid">' +
            '<div style="display:flex;justify-content:space-between;padding:var(--space-2) 0;font-size:var(--fs-small)"><dt class="text-muted">Status</dt><dd>' + ui.badge(p.status) + '</dd></div>' +
            '<div style="display:flex;justify-content:space-between;padding:var(--space-2) 0;font-size:var(--fs-small);border-top:var(--border)"><dt class="text-muted">Category</dt><dd>' + D.findCategory(p.category).name + '</dd></div>' +
            '<div style="display:flex;justify-content:space-between;padding:var(--space-2) 0;font-size:var(--fs-small);border-top:var(--border)"><dt class="text-muted">Works</dt><dd>' + U.esc(p.collabMethod) + '</dd></div>' +
            '<div style="display:flex;justify-content:space-between;padding:var(--space-2) 0;font-size:var(--fs-small);border-top:var(--border)"><dt class="text-muted">Duration</dt><dd>' + U.esc(p.duration) + '</dd></div>' +
          '</dl></div></section>' +
        '</aside></div>';

      CC.api.projects.activity(p.id).then((acts) => {
        const el = main.querySelector('[data-activity]'); if (!el) return;
        el.innerHTML = acts.length ? acts.slice(0, 8).map((a) => '<li>' + ui.avatar(a.actor, 'sm') + '<div><strong>' + U.esc(a.actor ? a.actor.name.split(' ')[0] : 'Someone') + '</strong> ' + U.esc(a.text) + '<time datetime="' + a.createdAt + '">' + U.timeAgo(a.createdAt) + '</time></div></li>').join('') : '<li class="text-sm">No activity yet.</li>';
      });

      const msForm = main.querySelector('[data-ms-form]');
      if (msForm) msForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const t = msForm.querySelector('#ms-title-in'), d = msForm.querySelector('#ms-date');
        if (!t.value.trim()) { t.focus(); ui.toast.error('Name the milestone'); return; }
        if (!d.value) { d.focus(); ui.toast.error('Pick a due date'); return; }
        CC.api.projects.addMilestone(p.id, t.value.trim(), new Date(d.value + 'T12:00:00').toISOString()).then(() => { ui.toast('Milestone added'); refresh(); });
      });
    }

    U.on(main, 'change', '[data-ms]', (e, box) => {
      CC.api.projects.toggleMilestone(current.id, Number(box.dataset.ms), box.checked).then(() => { if (box.checked) ui.toast('Milestone done', { duration: 2000 }); refresh(); }, (err) => { ui.toast.error('Couldn’t update the milestone', err.message); refresh(); });
    });

    U.on(main, 'click', '[data-remove]', (e, b) => {
      const s = CC.api.students.getSync(b.dataset.remove);
      ui.confirm({ title: 'Remove ' + s.name + '?', message: 'They’ll lose access to this team’s page. Their seat opens up for new applicants.', confirmText: 'Remove member', danger: true }).then((ok) => {
        if (!ok) return;
        const row = main.querySelector('[data-member="' + s.id + '"]'); if (row) row.classList.add('is-removing');
        CC.api.projects.removeMember(current.id, s.id).then(() => { ui.toast(s.name + ' was removed', { type: 'info' }); setTimeout(refresh, 300); }, (err) => { ui.toast.error('Couldn’t remove ' + s.name, err.message); refresh(); });
      });
    });

    U.on(main, 'click', '[data-assign]', (e, b) => {
      const s = CC.api.students.getSync(b.dataset.assign);
      const m = current.teamMembers.find((x) => x.studentId === s.id);
      const roles = current.requiredRoles.map((r) => r.title);
      const body = U.el('<form class="stack" style="--stack-gap:var(--space-4)" novalidate>' +
        ui.field({ id: 'role-pick', label: 'Role', type: 'select', value: roles.includes(m.role) ? m.role : '__custom', options: roles.map((r) => ({ value: r, label: r })).concat([{ value: '__custom', label: 'Something else…' }]) }) +
        '<div data-custom' + (roles.includes(m.role) ? ' hidden' : '') + '>' + ui.field({ id: 'role-custom', label: 'Custom role', value: roles.includes(m.role) ? '' : m.role, placeholder: 'e.g. QA tester' }) + '</div></form>');
      const dlg = ui.modal({ title: 'Assign a role', description: 'Choose ' + s.name.split(' ')[0] + '’s role on this team.', body: body, footer: '<button type="button" class="btn btn--secondary" data-close>Cancel</button><button type="button" class="btn btn--primary" data-save>Save role</button>' });
      ui.bindForm(dlg.root.querySelector('form'));
      const pick = dlg.root.querySelector('#role-pick'), custom = dlg.root.querySelector('[data-custom]');
      pick.addEventListener('change', () => { custom.hidden = pick.value !== '__custom'; if (!custom.hidden) custom.querySelector('input').focus(); });
      dlg.root.querySelector('[data-save]').addEventListener('click', () => {
        const role = pick.value === '__custom' ? dlg.root.querySelector('#role-custom').value.trim() : pick.value;
        if (!role) { ui.toast.error('Enter a role name'); return; }
        CC.api.projects.assignRole(current.id, s.id, role).then(() => { dlg.close(); ui.toast('Role updated', s.name + ' is now ' + role + '.'); refresh(); });
      });
    });

    U.on(main, 'click', '[data-invite]', (e, b) => ui.busy(b, CC.api.students.list({ excludeMe: true })).then(openInvite));

    function openInvite(students) {
      const memberIds = current.teamMembers.map((m) => m.studentId);
      const candidates = students.filter((s) => !memberIds.includes(s.id) && !s.sample && !s.unclaimed);
      const body = U.el('<div class="stack" style="--stack-gap:var(--space-4)">' + ui.searchBar({ id: 'invite-search', placeholder: 'Search by name or skill', size: 'sm', label: 'Search students' }) +
        ui.field({ id: 'invite-role', label: 'Role', required: true, placeholder: 'e.g. Backend developer', value: (current.requiredRoles[0] || {}).title || '' }) +
        '<div data-cands style="display:grid;gap:var(--space-2);max-height:320px;overflow:auto"></div></div>');
      const dlg = ui.modal({ title: 'Invite a member', description: 'They’ll get a notification with a link to the project.', body: body, size: 'lg', footer: '<button type="button" class="btn btn--primary" data-close>Done</button>' });
      const box = dlg.root.querySelector('[data-cands]');
      const invited = new Set();
      function draw(q) {
        q = (q || '').toLowerCase();
        const list = candidates.filter((s) => !q || s.name.toLowerCase().includes(q) || s.skills.some((k) => k.toLowerCase().includes(q))).slice(0, 12);
        box.innerHTML = list.length ? list.map((s) => '<div class="member" style="padding:var(--space-3) 0">' + ui.avatar(s, 'sm') + '<div><p class="member__name">' + U.esc(s.name) + '</p><p class="member__role">' + U.esc(s.skills.slice(0, 3).join(', ')) + '</p></div>' +
          '<button type="button" class="btn btn--' + (invited.has(s.id) ? 'ghost' : 'secondary') + ' btn--sm" data-send-invite="' + s.id + '"' + (invited.has(s.id) ? ' disabled' : '') + '>' + (invited.has(s.id) ? CC.icon('check', { size: 16 }) + 'Invited' : 'Invite') + '</button></div>').join('') : ui.emptyState({ art: 'people', title: 'No one matches', compact: true });
      }
      ui.bindSearch(dlg.root.querySelector('.searchbar'), draw, 120);
      U.on(box, 'click', '[data-send-invite]', (e, b) => {
        const role = dlg.root.querySelector('#invite-role').value.trim();
        if (!role) { ui.validateField(dlg.root.querySelector('#invite-role')); dlg.root.querySelector('#invite-role').focus(); return; }
        const s = CC.api.students.getSync(b.dataset.sendInvite);
        ui.busy(b, CC.api.projects.invite(current.id, s.id, role)).then(() => { invited.add(s.id); draw(dlg.root.querySelector('#invite-search').value); ui.toast('Invitation sent', s.name + ' was invited as ' + role + '.'); refresh(); }).catch((err) => ui.toast.error('Couldn’t send the invitation', err.message));
      });
      draw('');
    }
    return drawn;
  };
})(window.CC = window.CC || {});
